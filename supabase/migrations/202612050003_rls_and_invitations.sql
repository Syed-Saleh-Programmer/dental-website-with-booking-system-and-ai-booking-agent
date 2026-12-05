-- Migration 0003: Row-Level Security, Explicit Grants, Last-Admin Guard, and Staff Invitation RPCs

-- ---------------------------------------------------------------------------
-- 1. Helper Functions for Membership & Admin MFA Checks
-- ---------------------------------------------------------------------------

create or replace function public.is_active_clinic_member(
  p_clinic_id uuid,
  p_roles text[] default array['admin', 'manager', 'staff']::text[],
  p_user_id uuid default auth.uid()
)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.staff_memberships sm
    where sm.clinic_id = p_clinic_id
      and sm.user_id = p_user_id
      and sm.status = 'active'
      and sm.role = any(p_roles)
  );
$$;

create or replace function public.current_jwt_aal()
returns text
language sql
stable
as $$
  select coalesce(auth.jwt()->>'aal', 'aal1');
$$;

create or replace function public.is_clinic_admin_with_mfa(
  p_clinic_id uuid,
  p_user_id uuid default auth.uid(),
  p_aal text default public.current_jwt_aal()
)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select p_user_id is not null
    and p_aal = 'aal2'
    and public.is_active_clinic_member(p_clinic_id, array['admin']::text[], p_user_id);
$$;

-- ---------------------------------------------------------------------------
-- 2. Trigger: Prevent removing, revoking, or demoting the sole active admin
-- ---------------------------------------------------------------------------

create or replace function public.prevent_removing_last_admin()
returns trigger
language plpgsql
as $$
declare
  v_remaining_admins integer;
begin
  if (tg_op = 'DELETE' and old.role = 'admin' and old.status = 'active')
     or (tg_op = 'UPDATE' and old.role = 'admin' and old.status = 'active'
         and (new.role <> 'admin' or new.status <> 'active')) then
    select count(*) into v_remaining_admins
    from public.staff_memberships sm
    where sm.clinic_id = old.clinic_id
      and sm.role = 'admin'
      and sm.status = 'active'
      and sm.id <> old.id;

    if v_remaining_admins = 0 then
      raise exception 'LAST_ADMIN_PROTECTED: Cannot remove, revoke, or demote the sole active clinic admin.';
    end if;
  end if;

  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;

create trigger trg_prevent_removing_last_admin
  before update or delete on public.staff_memberships
  for each row
  execute function public.prevent_removing_last_admin();

-- ---------------------------------------------------------------------------
-- 3. Enable RLS on all operational tables
-- ---------------------------------------------------------------------------

alter table public.clinics enable row level security;
alter table public.locations enable row level security;
alter table public.staff_memberships enable row level security;
alter table public.staff_invitations enable row level security;
alter table public.providers enable row level security;
alter table public.resources enable row level security;
alter table public.services enable row level security;
alter table public.provider_services enable row level security;
alter table public.availability_rules enable row level security;
alter table public.availability_exceptions enable row level security;
alter table public.patients enable row level security;
alter table public.patient_contacts enable row level security;
alter table public.contact_preferences enable row level security;
alter table public.appointments enable row level security;
alter table public.booking_holds enable row level security;
alter table public.resource_reservations enable row level security;
alter table public.appointment_events enable row level security;
alter table public.appointment_management_tokens enable row level security;
alter table public.waitlist_entries enable row level security;
alter table public.support_cases enable row level security;
alter table public.conversations enable row level security;
alter table public.conversation_messages enable row level security;
alter table public.knowledge_sources enable row level security;
alter table public.knowledge_chunks enable row level security;
alter table public.knowledge_jobs enable row level security;
alter table public.notification_jobs enable row level security;
alter table public.delivery_events enable row level security;
alter table public.idempotency_keys enable row level security;
alter table public.audit_events enable row level security;

-- Lock down direct anonymous / public table privileges; server handles public APIs
revoke all on all tables in schema public from anon;
revoke all on all tables in schema public from authenticated;

-- Grant explicit authenticated reads/writes where governed by RLS
grant select on public.clinics, public.locations, public.providers, public.resources,
  public.services, public.provider_services, public.availability_rules, public.availability_exceptions
  to authenticated;

grant select on public.staff_memberships, public.staff_invitations, public.audit_events
  to authenticated;

grant select, insert, update on public.patients, public.patient_contacts, public.contact_preferences,
  public.appointments, public.booking_holds, public.waitlist_entries, public.support_cases,
  public.conversations, public.conversation_messages
  to authenticated;

grant select on public.resource_reservations, public.appointment_events, public.notification_jobs,
  public.delivery_events, public.knowledge_sources, public.knowledge_chunks
  to authenticated;

-- ---------------------------------------------------------------------------
-- 4. RLS Policies (Clinic-Scoped & Role-Scoped)
-- ---------------------------------------------------------------------------

-- Clinic & catalog tables: active members can view their clinic
create policy "members_select_clinics" on public.clinics
  for select to authenticated
  using (public.is_active_clinic_member(id));

create policy "managers_update_clinics" on public.clinics
  for update to authenticated
  using (public.is_active_clinic_member(id, array['admin', 'manager']::text[]))
  with check (public.is_active_clinic_member(id, array['admin', 'manager']::text[]));

create policy "members_select_locations" on public.locations
  for select to authenticated
  using (public.is_active_clinic_member(clinic_id));

create policy "members_select_providers" on public.providers
  for select to authenticated
  using (public.is_active_clinic_member(clinic_id));

create policy "members_select_resources" on public.resources
  for select to authenticated
  using (public.is_active_clinic_member(clinic_id));

create policy "members_select_services" on public.services
  for select to authenticated
  using (public.is_active_clinic_member(clinic_id));

create policy "managers_manage_services" on public.services
  for all to authenticated
  using (public.is_active_clinic_member(clinic_id, array['admin', 'manager']::text[]))
  with check (public.is_active_clinic_member(clinic_id, array['admin', 'manager']::text[]));

create policy "members_select_provider_services" on public.provider_services
  for select to authenticated
  using (public.is_active_clinic_member(clinic_id));

create policy "members_select_availability_rules" on public.availability_rules
  for select to authenticated
  using (public.is_active_clinic_member(clinic_id));

create policy "managers_manage_availability_rules" on public.availability_rules
  for all to authenticated
  using (public.is_active_clinic_member(clinic_id, array['admin', 'manager']::text[]))
  with check (public.is_active_clinic_member(clinic_id, array['admin', 'manager']::text[]));

create policy "members_select_availability_exceptions" on public.availability_exceptions
  for select to authenticated
  using (public.is_active_clinic_member(clinic_id));

create policy "managers_manage_availability_exceptions" on public.availability_exceptions
  for all to authenticated
  using (public.is_active_clinic_member(clinic_id, array['admin', 'manager']::text[]))
  with check (public.is_active_clinic_member(clinic_id, array['admin', 'manager']::text[]));

-- Staff memberships: users can read own membership; admins read clinic memberships
create policy "users_select_own_membership" on public.staff_memberships
  for select to authenticated
  using (user_id = auth.uid() or public.is_active_clinic_member(clinic_id, array['admin', 'manager']::text[]));

-- Invitations: ADMIN ONLY (with MFA on writes via RPCs)
create policy "admins_select_invitations" on public.staff_invitations
  for select to authenticated
  using (public.is_active_clinic_member(clinic_id, array['admin']::text[]));

-- Audit events: ADMIN ONLY
create policy "admins_select_audit_events" on public.audit_events
  for select to authenticated
  using (public.is_active_clinic_member(clinic_id, array['admin']::text[]));

-- Patients & bookings: active clinic members only
create policy "members_access_patients" on public.patients
  for all to authenticated
  using (public.is_active_clinic_member(clinic_id))
  with check (public.is_active_clinic_member(clinic_id));

create policy "members_access_patient_contacts" on public.patient_contacts
  for all to authenticated
  using (public.is_active_clinic_member(clinic_id))
  with check (public.is_active_clinic_member(clinic_id));

create policy "members_access_contact_preferences" on public.contact_preferences
  for all to authenticated
  using (public.is_active_clinic_member(clinic_id))
  with check (public.is_active_clinic_member(clinic_id));

create policy "members_access_appointments" on public.appointments
  for all to authenticated
  using (public.is_active_clinic_member(clinic_id))
  with check (public.is_active_clinic_member(clinic_id));

create policy "members_access_booking_holds" on public.booking_holds
  for all to authenticated
  using (public.is_active_clinic_member(clinic_id))
  with check (public.is_active_clinic_member(clinic_id));

create policy "members_select_resource_reservations" on public.resource_reservations
  for select to authenticated
  using (public.is_active_clinic_member(clinic_id));

create policy "members_select_appointment_events" on public.appointment_events
  for select to authenticated
  using (public.is_active_clinic_member(clinic_id));

create policy "members_access_waitlist" on public.waitlist_entries
  for all to authenticated
  using (public.is_active_clinic_member(clinic_id))
  with check (public.is_active_clinic_member(clinic_id));

create policy "members_access_support_cases" on public.support_cases
  for all to authenticated
  using (public.is_active_clinic_member(clinic_id))
  with check (public.is_active_clinic_member(clinic_id));

create policy "members_access_conversations" on public.conversations
  for all to authenticated
  using (public.is_active_clinic_member(clinic_id))
  with check (public.is_active_clinic_member(clinic_id));

create policy "members_access_conversation_messages" on public.conversation_messages
  for all to authenticated
  using (public.is_active_clinic_member(clinic_id))
  with check (public.is_active_clinic_member(clinic_id));

create policy "members_select_notifications" on public.notification_jobs
  for select to authenticated
  using (public.is_active_clinic_member(clinic_id));

create policy "members_select_delivery_events" on public.delivery_events
  for select to authenticated
  using (clinic_id is not null and public.is_active_clinic_member(clinic_id));

create policy "members_select_knowledge_sources" on public.knowledge_sources
  for select to authenticated
  using (public.is_active_clinic_member(clinic_id));

create policy "members_select_knowledge_chunks" on public.knowledge_chunks
  for select to authenticated
  using (public.is_active_clinic_member(clinic_id));

-- ---------------------------------------------------------------------------
-- 5. Admin-Only Invitation & Membership RPCs (Enforce Admin + MFA)
-- ---------------------------------------------------------------------------

create or replace function public.create_staff_invitation(
  p_clinic_id uuid,
  p_email text,
  p_role text,
  p_token_hash text,
  p_expires_at timestamptz,
  p_actor_user_id uuid default auth.uid(),
  p_actor_aal text default public.current_jwt_aal()
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_email_norm text := lower(trim(coalesce(p_email, '')));
  v_effective_actor uuid := case when auth.role() = 'service_role' then p_actor_user_id else auth.uid() end;
  v_effective_aal text := case when auth.role() = 'service_role' then coalesce(p_actor_aal, 'aal1') else public.current_jwt_aal() end;
  v_invitation_id uuid;
begin
  if p_role not in ('manager', 'staff') then
    return jsonb_build_object('ok', false, 'code', 'INVALID_ROLE', 'message', 'Invitations can only assign manager or staff roles.');
  end if;

  if v_email_norm = '' or position('@' in v_email_norm) = 0 then
    return jsonb_build_object('ok', false, 'code', 'INVALID_EMAIL', 'message', 'A valid email address is required.');
  end if;

  if not public.is_clinic_admin_with_mfa(p_clinic_id, v_effective_actor, v_effective_aal) then
    return jsonb_build_object('ok', false, 'code', 'FORBIDDEN', 'message', 'Active clinic admin membership with MFA (aal2) is required to invite staff.');
  end if;

  -- Expire any stale pending invitation for the same email
  update public.staff_invitations
     set status = 'expired'
   where clinic_id = p_clinic_id
     and lower(email) = v_email_norm
     and status = 'pending'
     and expires_at <= clock_timestamp();

  if exists (
    select 1 from public.staff_invitations
    where clinic_id = p_clinic_id and lower(email) = v_email_norm and status = 'pending'
  ) then
    return jsonb_build_object('ok', false, 'code', 'INVITE_ALREADY_PENDING', 'message', 'A pending invitation already exists for this email.');
  end if;

  insert into public.staff_invitations (
    clinic_id, email, role, token_hash, status, invited_by_user_id, expires_at
  ) values (
    p_clinic_id, v_email_norm, p_role, p_token_hash, 'pending', v_effective_actor, p_expires_at
  ) returning id into v_invitation_id;

  insert into public.audit_events (
    clinic_id, actor_user_id, actor_role, action, entity_type, entity_id, metadata
  ) values (
    p_clinic_id, v_effective_actor, 'admin', 'staff_invitation.created', 'staff_invitation', v_invitation_id,
    jsonb_build_object('invited_email', v_email_norm, 'role', p_role, 'expires_at', p_expires_at)
  );

  return jsonb_build_object(
    'ok', true,
    'invitation_id', v_invitation_id,
    'email', v_email_norm,
    'role', p_role,
    'expires_at', p_expires_at
  );
end;
$$;

create or replace function public.resend_staff_invitation(
  p_clinic_id uuid,
  p_invitation_id uuid,
  p_new_token_hash text,
  p_new_expires_at timestamptz,
  p_actor_user_id uuid default auth.uid(),
  p_actor_aal text default public.current_jwt_aal()
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_effective_actor uuid := case when auth.role() = 'service_role' then p_actor_user_id else auth.uid() end;
  v_effective_aal text := case when auth.role() = 'service_role' then coalesce(p_actor_aal, 'aal1') else public.current_jwt_aal() end;
  v_invite record;
begin
  if not public.is_clinic_admin_with_mfa(p_clinic_id, v_effective_actor, v_effective_aal) then
    return jsonb_build_object('ok', false, 'code', 'FORBIDDEN', 'message', 'Active clinic admin membership with MFA (aal2) is required.');
  end if;

  select * into v_invite
  from public.staff_invitations
  where clinic_id = p_clinic_id and id = p_invitation_id
  for update;

  if not found then
    return jsonb_build_object('ok', false, 'code', 'NOT_FOUND', 'message', 'Invitation not found.');
  end if;

  if v_invite.status not in ('pending', 'expired') then
    return jsonb_build_object('ok', false, 'code', 'INVALID_STATE', 'message', 'Cannot resend an invitation in status ' || v_invite.status || '.');
  end if;

  update public.staff_invitations
     set token_hash = p_new_token_hash,
         expires_at = p_new_expires_at,
         status = 'pending'
   where id = v_invite.id;

  insert into public.audit_events (
    clinic_id, actor_user_id, actor_role, action, entity_type, entity_id, metadata
  ) values (
    p_clinic_id, v_effective_actor, 'admin', 'staff_invitation.resent', 'staff_invitation', v_invite.id,
    jsonb_build_object('invited_email', v_invite.email, 'expires_at', p_new_expires_at)
  );

  return jsonb_build_object('ok', true, 'invitation_id', v_invite.id, 'email', v_invite.email, 'expires_at', p_new_expires_at);
end;
$$;

create or replace function public.revoke_staff_invitation(
  p_clinic_id uuid,
  p_invitation_id uuid,
  p_actor_user_id uuid default auth.uid(),
  p_actor_aal text default public.current_jwt_aal()
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_effective_actor uuid := case when auth.role() = 'service_role' then p_actor_user_id else auth.uid() end;
  v_effective_aal text := case when auth.role() = 'service_role' then coalesce(p_actor_aal, 'aal1') else public.current_jwt_aal() end;
  v_invite record;
begin
  if not public.is_clinic_admin_with_mfa(p_clinic_id, v_effective_actor, v_effective_aal) then
    return jsonb_build_object('ok', false, 'code', 'FORBIDDEN', 'message', 'Active clinic admin membership with MFA (aal2) is required.');
  end if;

  select * into v_invite
  from public.staff_invitations
  where clinic_id = p_clinic_id and id = p_invitation_id
  for update;

  if not found then
    return jsonb_build_object('ok', false, 'code', 'NOT_FOUND', 'message', 'Invitation not found.');
  end if;

  if v_invite.status <> 'pending' then
    return jsonb_build_object('ok', false, 'code', 'INVALID_STATE', 'message', 'Only pending invitations can be revoked.');
  end if;

  update public.staff_invitations
     set status = 'revoked',
         revoked_at = clock_timestamp()
   where id = v_invite.id;

  insert into public.audit_events (
    clinic_id, actor_user_id, actor_role, action, entity_type, entity_id, metadata
  ) values (
    p_clinic_id, v_effective_actor, 'admin', 'staff_invitation.revoked', 'staff_invitation', v_invite.id,
    jsonb_build_object('invited_email', v_invite.email)
  );

  return jsonb_build_object('ok', true, 'invitation_id', v_invite.id, 'status', 'revoked');
end;
$$;

create or replace function public.accept_staff_invitation(
  p_token_hash text,
  p_user_id uuid default auth.uid(),
  p_user_email text default (auth.jwt()->>'email'),
  p_email_verified boolean default true
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_now timestamptz := clock_timestamp();
  v_effective_user uuid := case when auth.role() = 'service_role' then p_user_id else auth.uid() end;
  v_effective_email text := lower(trim(case when auth.role() = 'service_role' then coalesce(p_user_email, '') else coalesce(auth.jwt()->>'email', '') end));
  v_invite record;
  v_membership_id uuid;
begin
  if v_effective_user is null or v_effective_email = '' or not coalesce(p_email_verified, false) then
    return jsonb_build_object('ok', false, 'code', 'AUTH_REQUIRED', 'message', 'A verified account is required to accept an invitation.');
  end if;

  select * into v_invite
  from public.staff_invitations
  where token_hash = p_token_hash
  for update;

  if not found then
    return jsonb_build_object('ok', false, 'code', 'INVALID_TOKEN', 'message', 'Invitation not found.');
  end if;

  if v_invite.status <> 'pending' then
    return jsonb_build_object('ok', false, 'code', 'INVALID_TOKEN', 'message', 'Invitation is no longer active.');
  end if;

  if v_invite.expires_at <= v_now then
    update public.staff_invitations set status = 'expired' where id = v_invite.id;
    return jsonb_build_object('ok', false, 'code', 'INVITATION_EXPIRED', 'message', 'Invitation has expired.');
  end if;

  if lower(v_invite.email) <> v_effective_email then
    return jsonb_build_object('ok', false, 'code', 'EMAIL_MISMATCH', 'message', 'This invitation belongs to a different email address.');
  end if;

  insert into public.staff_memberships (
    clinic_id, user_id, role, status, invited_by_user_id
  ) values (
    v_invite.clinic_id, v_effective_user, v_invite.role, 'active', v_invite.invited_by_user_id
  )
  on conflict (clinic_id, user_id) do update
    set role = excluded.role,
        status = 'active',
        revoked_at = null,
        invited_by_user_id = excluded.invited_by_user_id
  returning id into v_membership_id;

  update public.staff_invitations
     set status = 'accepted',
         accepted_by_user_id = v_effective_user,
         accepted_at = v_now
   where id = v_invite.id;

  insert into public.audit_events (
    clinic_id, actor_user_id, actor_role, action, entity_type, entity_id, metadata
  ) values (
    v_invite.clinic_id, v_effective_user, v_invite.role, 'staff_invitation.accepted', 'staff_membership', v_membership_id,
    jsonb_build_object('invitation_id', v_invite.id, 'role', v_invite.role)
  );

  return jsonb_build_object(
    'ok', true,
    'clinic_id', v_invite.clinic_id,
    'membership_id', v_membership_id,
    'role', v_invite.role
  );
end;
$$;

create or replace function public.revoke_staff_membership(
  p_clinic_id uuid,
  p_target_user_id uuid,
  p_actor_user_id uuid default auth.uid(),
  p_actor_aal text default public.current_jwt_aal()
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_effective_actor uuid := case when auth.role() = 'service_role' then p_actor_user_id else auth.uid() end;
  v_effective_aal text := case when auth.role() = 'service_role' then coalesce(p_actor_aal, 'aal1') else public.current_jwt_aal() end;
  v_membership record;
begin
  if not public.is_clinic_admin_with_mfa(p_clinic_id, v_effective_actor, v_effective_aal) then
    return jsonb_build_object('ok', false, 'code', 'FORBIDDEN', 'message', 'Active clinic admin membership with MFA (aal2) is required.');
  end if;

  select * into v_membership
  from public.staff_memberships
  where clinic_id = p_clinic_id and user_id = p_target_user_id
  for update;

  if not found then
    return jsonb_build_object('ok', false, 'code', 'NOT_FOUND', 'message', 'Membership not found.');
  end if;

  begin
    update public.staff_memberships
       set status = 'revoked',
           revoked_at = clock_timestamp()
     where id = v_membership.id;
  exception
    when raise_exception then
      return jsonb_build_object('ok', false, 'code', 'LAST_ADMIN_PROTECTED', 'message', sqlerrm);
  end;

  insert into public.audit_events (
    clinic_id, actor_user_id, actor_role, action, entity_type, entity_id, metadata
  ) values (
    p_clinic_id, v_effective_actor, 'admin', 'staff_membership.revoked', 'staff_membership', v_membership.id,
    jsonb_build_object('target_user_id', p_target_user_id, 'previous_role', v_membership.role)
  );

  return jsonb_build_object('ok', true, 'membership_id', v_membership.id, 'status', 'revoked');
end;
$$;

-- Restrict RPC execute grants explicitly
revoke all on function public.expire_stale_booking_holds(uuid) from public, anon, authenticated;
revoke all on function public.create_booking_transaction(uuid, uuid, uuid, timestamptz, text, text, text, text, text, text, text, text, uuid, uuid, text, uuid, boolean) from public, anon, authenticated;
revoke all on function public.approve_booking_hold(uuid, uuid, uuid, text, text, text) from public, anon, authenticated;
revoke all on function public.decline_booking_hold(uuid, uuid, uuid, text) from public, anon, authenticated;
revoke all on function public.reschedule_appointment_transaction(uuid, uuid, integer, timestamptz, text, uuid, uuid, uuid, text, text, text) from public, anon, authenticated;
revoke all on function public.cancel_appointment_transaction(uuid, uuid, integer, text, uuid, text) from public, anon, authenticated;
revoke all on function public.create_availability_exception_and_flag(uuid, uuid, text, timestamptz, timestamptz, text, uuid, uuid, uuid) from public, anon, authenticated;

revoke all on function public.create_staff_invitation(uuid, text, text, text, timestamptz, uuid, text) from public, anon;
revoke all on function public.resend_staff_invitation(uuid, uuid, text, timestamptz, uuid, text) from public, anon;
revoke all on function public.revoke_staff_invitation(uuid, uuid, uuid, text) from public, anon;
revoke all on function public.accept_staff_invitation(text, uuid, text, boolean) from public, anon;
revoke all on function public.revoke_staff_membership(uuid, uuid, uuid, text) from public, anon;

grant execute on function public.create_staff_invitation(uuid, text, text, text, timestamptz, uuid, text) to authenticated, service_role;
grant execute on function public.resend_staff_invitation(uuid, uuid, text, timestamptz, uuid, text) to authenticated, service_role;
grant execute on function public.revoke_staff_invitation(uuid, uuid, uuid, text) to authenticated, service_role;
grant execute on function public.accept_staff_invitation(text, uuid, text, boolean) to authenticated, service_role;
grant execute on function public.revoke_staff_membership(uuid, uuid, uuid, text) to authenticated, service_role;
