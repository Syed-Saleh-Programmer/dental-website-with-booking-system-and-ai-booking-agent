-- Migration 0004: Harden search_path, move RLS helpers to private schema, restrict RPC grants, and clean up RLS policy performance

create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- 1. Pin search_path on all helper/trigger functions
-- ---------------------------------------------------------------------------
alter function public.set_updated_at() set search_path = public;
alter function public.generate_reference_code() set search_path = public;
alter function public.is_within_operating_hours(uuid, uuid, uuid, text, timestamptz, timestamptz) set search_path = public, extensions;
alter function public.current_jwt_aal() set search_path = public;
alter function public.prevent_removing_last_admin() set search_path = public;

-- ---------------------------------------------------------------------------
-- 2. Move SECURITY DEFINER RLS helpers out of exposed public schema
-- ---------------------------------------------------------------------------
create or replace function private.is_active_clinic_member(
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

create or replace function private.is_clinic_admin_with_mfa(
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
    and private.is_active_clinic_member(p_clinic_id, array['admin']::text[], p_user_id);
$$;

revoke all on function private.is_active_clinic_member(uuid, text[], uuid) from public, anon;
revoke all on function private.is_clinic_admin_with_mfa(uuid, uuid, text) from public, anon;
grant execute on function private.is_active_clinic_member(uuid, text[], uuid) to authenticated, service_role;
grant execute on function private.is_clinic_admin_with_mfa(uuid, uuid, text) to authenticated, service_role;

-- Update invitation RPCs to reference private.is_clinic_admin_with_mfa and restrict execution to service_role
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
set search_path = public, private, extensions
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

  if not private.is_clinic_admin_with_mfa(p_clinic_id, v_effective_actor, v_effective_aal) then
    return jsonb_build_object('ok', false, 'code', 'FORBIDDEN', 'message', 'Active clinic admin membership with MFA (aal2) is required to invite staff.');
  end if;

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
set search_path = public, private, extensions
as $$
declare
  v_effective_actor uuid := case when auth.role() = 'service_role' then p_actor_user_id else auth.uid() end;
  v_effective_aal text := case when auth.role() = 'service_role' then coalesce(p_actor_aal, 'aal1') else public.current_jwt_aal() end;
  v_invite record;
begin
  if not private.is_clinic_admin_with_mfa(p_clinic_id, v_effective_actor, v_effective_aal) then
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
set search_path = public, private, extensions
as $$
declare
  v_effective_actor uuid := case when auth.role() = 'service_role' then p_actor_user_id else auth.uid() end;
  v_effective_aal text := case when auth.role() = 'service_role' then coalesce(p_actor_aal, 'aal1') else public.current_jwt_aal() end;
  v_invite record;
begin
  if not private.is_clinic_admin_with_mfa(p_clinic_id, v_effective_actor, v_effective_aal) then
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

create or replace function public.revoke_staff_membership(
  p_clinic_id uuid,
  p_target_user_id uuid,
  p_actor_user_id uuid default auth.uid(),
  p_actor_aal text default public.current_jwt_aal()
)
returns jsonb
language plpgsql
security definer
set search_path = public, private, extensions
as $$
declare
  v_effective_actor uuid := case when auth.role() = 'service_role' then p_actor_user_id else auth.uid() end;
  v_effective_aal text := case when auth.role() = 'service_role' then coalesce(p_actor_aal, 'aal1') else public.current_jwt_aal() end;
  v_membership record;
begin
  if not private.is_clinic_admin_with_mfa(p_clinic_id, v_effective_actor, v_effective_aal) then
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

-- Restrict all SECURITY DEFINER RPCs to service_role only (Next.js server validates session & MFA)
revoke all on function public.create_staff_invitation(uuid, text, text, text, timestamptz, uuid, text) from public, anon, authenticated;
revoke all on function public.resend_staff_invitation(uuid, uuid, text, timestamptz, uuid, text) from public, anon, authenticated;
revoke all on function public.revoke_staff_invitation(uuid, uuid, uuid, text) from public, anon, authenticated;
revoke all on function public.accept_staff_invitation(text, uuid, text, boolean) from public, anon, authenticated;
revoke all on function public.revoke_staff_membership(uuid, uuid, uuid, text) from public, anon, authenticated;

grant execute on function public.create_staff_invitation(uuid, text, text, text, timestamptz, uuid, text) to service_role;
grant execute on function public.resend_staff_invitation(uuid, uuid, text, timestamptz, uuid, text) to service_role;
grant execute on function public.revoke_staff_invitation(uuid, uuid, uuid, text) to service_role;
grant execute on function public.accept_staff_invitation(text, uuid, text, boolean) to service_role;
grant execute on function public.revoke_staff_membership(uuid, uuid, uuid, text) to service_role;

-- ---------------------------------------------------------------------------
-- 3. Update RLS policies to use private.is_active_clinic_member, fix initplan,
--    and split FOR ALL policies so SELECT only evaluates one permissive policy
-- ---------------------------------------------------------------------------

drop policy "members_select_clinics" on public.clinics;
create policy "members_select_clinics" on public.clinics for select to authenticated
  using (private.is_active_clinic_member(id));

drop policy "managers_update_clinics" on public.clinics;
create policy "managers_update_clinics" on public.clinics for update to authenticated
  using (private.is_active_clinic_member(id, array['admin', 'manager']::text[]))
  with check (private.is_active_clinic_member(id, array['admin', 'manager']::text[]));

drop policy "members_select_locations" on public.locations;
create policy "members_select_locations" on public.locations for select to authenticated
  using (private.is_active_clinic_member(clinic_id));

drop policy "members_select_providers" on public.providers;
create policy "members_select_providers" on public.providers for select to authenticated
  using (private.is_active_clinic_member(clinic_id));

drop policy "members_select_resources" on public.resources;
create policy "members_select_resources" on public.resources for select to authenticated
  using (private.is_active_clinic_member(clinic_id));

drop policy "members_select_services" on public.services;
drop policy "managers_manage_services" on public.services;
create policy "members_select_services" on public.services for select to authenticated
  using (private.is_active_clinic_member(clinic_id));
create policy "managers_insert_services" on public.services for insert to authenticated
  with check (private.is_active_clinic_member(clinic_id, array['admin', 'manager']::text[]));
create policy "managers_update_services" on public.services for update to authenticated
  using (private.is_active_clinic_member(clinic_id, array['admin', 'manager']::text[]))
  with check (private.is_active_clinic_member(clinic_id, array['admin', 'manager']::text[]));
create policy "managers_delete_services" on public.services for delete to authenticated
  using (private.is_active_clinic_member(clinic_id, array['admin', 'manager']::text[]));

drop policy "members_select_provider_services" on public.provider_services;
create policy "members_select_provider_services" on public.provider_services for select to authenticated
  using (private.is_active_clinic_member(clinic_id));

drop policy "members_select_availability_rules" on public.availability_rules;
drop policy "managers_manage_availability_rules" on public.availability_rules;
create policy "members_select_availability_rules" on public.availability_rules for select to authenticated
  using (private.is_active_clinic_member(clinic_id));
create policy "managers_insert_availability_rules" on public.availability_rules for insert to authenticated
  with check (private.is_active_clinic_member(clinic_id, array['admin', 'manager']::text[]));
create policy "managers_update_availability_rules" on public.availability_rules for update to authenticated
  using (private.is_active_clinic_member(clinic_id, array['admin', 'manager']::text[]))
  with check (private.is_active_clinic_member(clinic_id, array['admin', 'manager']::text[]));
create policy "managers_delete_availability_rules" on public.availability_rules for delete to authenticated
  using (private.is_active_clinic_member(clinic_id, array['admin', 'manager']::text[]));

drop policy "members_select_availability_exceptions" on public.availability_exceptions;
drop policy "managers_manage_availability_exceptions" on public.availability_exceptions;
create policy "members_select_availability_exceptions" on public.availability_exceptions for select to authenticated
  using (private.is_active_clinic_member(clinic_id));
create policy "managers_insert_availability_exceptions" on public.availability_exceptions for insert to authenticated
  with check (private.is_active_clinic_member(clinic_id, array['admin', 'manager']::text[]));
create policy "managers_update_availability_exceptions" on public.availability_exceptions for update to authenticated
  using (private.is_active_clinic_member(clinic_id, array['admin', 'manager']::text[]))
  with check (private.is_active_clinic_member(clinic_id, array['admin', 'manager']::text[]));
create policy "managers_delete_availability_exceptions" on public.availability_exceptions for delete to authenticated
  using (private.is_active_clinic_member(clinic_id, array['admin', 'manager']::text[]));

drop policy "users_select_own_membership" on public.staff_memberships;
create policy "users_select_own_membership" on public.staff_memberships for select to authenticated
  using (user_id = (select auth.uid()) or private.is_active_clinic_member(clinic_id, array['admin', 'manager']::text[]));

drop policy "admins_select_invitations" on public.staff_invitations;
create policy "admins_select_invitations" on public.staff_invitations for select to authenticated
  using (private.is_active_clinic_member(clinic_id, array['admin']::text[]));

drop policy "admins_select_audit_events" on public.audit_events;
create policy "admins_select_audit_events" on public.audit_events for select to authenticated
  using (private.is_active_clinic_member(clinic_id, array['admin']::text[]));

drop policy "members_access_patients" on public.patients;
create policy "members_access_patients" on public.patients for all to authenticated
  using (private.is_active_clinic_member(clinic_id))
  with check (private.is_active_clinic_member(clinic_id));

drop policy "members_access_patient_contacts" on public.patient_contacts;
create policy "members_access_patient_contacts" on public.patient_contacts for all to authenticated
  using (private.is_active_clinic_member(clinic_id))
  with check (private.is_active_clinic_member(clinic_id));

drop policy "members_access_contact_preferences" on public.contact_preferences;
create policy "members_access_contact_preferences" on public.contact_preferences for all to authenticated
  using (private.is_active_clinic_member(clinic_id))
  with check (private.is_active_clinic_member(clinic_id));

drop policy "members_access_appointments" on public.appointments;
create policy "members_access_appointments" on public.appointments for all to authenticated
  using (private.is_active_clinic_member(clinic_id))
  with check (private.is_active_clinic_member(clinic_id));

drop policy "members_access_booking_holds" on public.booking_holds;
create policy "members_access_booking_holds" on public.booking_holds for all to authenticated
  using (private.is_active_clinic_member(clinic_id))
  with check (private.is_active_clinic_member(clinic_id));

drop policy "members_select_resource_reservations" on public.resource_reservations;
create policy "members_select_resource_reservations" on public.resource_reservations for select to authenticated
  using (private.is_active_clinic_member(clinic_id));

drop policy "members_select_appointment_events" on public.appointment_events;
create policy "members_select_appointment_events" on public.appointment_events for select to authenticated
  using (private.is_active_clinic_member(clinic_id));

drop policy "members_access_waitlist" on public.waitlist_entries;
create policy "members_access_waitlist" on public.waitlist_entries for all to authenticated
  using (private.is_active_clinic_member(clinic_id))
  with check (private.is_active_clinic_member(clinic_id));

drop policy "members_access_support_cases" on public.support_cases;
create policy "members_access_support_cases" on public.support_cases for all to authenticated
  using (private.is_active_clinic_member(clinic_id))
  with check (private.is_active_clinic_member(clinic_id));

drop policy "members_access_conversations" on public.conversations;
create policy "members_access_conversations" on public.conversations for all to authenticated
  using (private.is_active_clinic_member(clinic_id))
  with check (private.is_active_clinic_member(clinic_id));

drop policy "members_access_conversation_messages" on public.conversation_messages;
create policy "members_access_conversation_messages" on public.conversation_messages for all to authenticated
  using (private.is_active_clinic_member(clinic_id))
  with check (private.is_active_clinic_member(clinic_id));

drop policy "members_select_notifications" on public.notification_jobs;
create policy "members_select_notifications" on public.notification_jobs for select to authenticated
  using (private.is_active_clinic_member(clinic_id));

drop policy "members_select_delivery_events" on public.delivery_events;
create policy "members_select_delivery_events" on public.delivery_events for select to authenticated
  using (clinic_id is not null and private.is_active_clinic_member(clinic_id));

drop policy "members_select_knowledge_sources" on public.knowledge_sources;
create policy "members_select_knowledge_sources" on public.knowledge_sources for select to authenticated
  using (private.is_active_clinic_member(clinic_id));

drop policy "members_select_knowledge_chunks" on public.knowledge_chunks;
create policy "members_select_knowledge_chunks" on public.knowledge_chunks for select to authenticated
  using (private.is_active_clinic_member(clinic_id));

-- Now safe to drop the public copies
drop function if exists public.is_clinic_admin_with_mfa(uuid, uuid, text);
drop function if exists public.is_active_clinic_member(uuid, text[], uuid);
