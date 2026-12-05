-- Migration 0002: Transactional Booking, Hold Expiry, Reschedule, Cancel, and Closure RPCs

-- ---------------------------------------------------------------------------
-- Helper: Generate readable clinic booking reference (e.g., CCF-8F3K2A)
-- ---------------------------------------------------------------------------
create or replace function public.generate_reference_code()
returns text
language plpgsql
as $$
declare
  v_chars constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  v_code text := 'CCF-';
  i integer;
begin
  for i in 1..6 loop
    v_code := v_code || substr(v_chars, 1 + floor(random() * length(v_chars))::integer, 1);
  end loop;
  return v_code;
end;
$$;

-- ---------------------------------------------------------------------------
-- Helper: Verify [p_starts_at, p_ends_at) fits local operating hours
-- ---------------------------------------------------------------------------
create or replace function public.is_within_operating_hours(
  p_clinic_id uuid,
  p_location_id uuid,
  p_provider_id uuid,
  p_timezone text,
  p_starts_at timestamptz,
  p_ends_at timestamptz
)
returns boolean
language plpgsql
stable
as $$
declare
  v_local_start timestamp;
  v_local_end timestamp;
  v_dow integer;
  v_has_provider_rules boolean;
  v_ok boolean := false;
begin
  v_local_start := p_starts_at at time zone p_timezone;
  v_local_end := p_ends_at at time zone p_timezone;

  -- Do not span across midnight local time
  if v_local_start::date <> v_local_end::date then
    return false;
  end if;

  -- Allow if explicitly covered by an extended_hours exception
  select exists (
    select 1
    from public.availability_exceptions ae
    where ae.clinic_id = p_clinic_id
      and ae.location_id = p_location_id
      and ae.kind = 'extended_hours'
      and (ae.provider_id is null or ae.provider_id = p_provider_id)
      and tstzrange(ae.starts_at, ae.ends_at, '[)') @> tstzrange(p_starts_at, p_ends_at, '[)')
  ) into v_ok;

  if v_ok then
    return true;
  end if;

  v_dow := extract(dow from v_local_start)::integer;

  -- Check if provider has explicit rules on that clinic
  select exists (
    select 1
    from public.availability_rules ar
    where ar.clinic_id = p_clinic_id
      and ar.location_id = p_location_id
      and ar.provider_id = p_provider_id
      and ar.is_active = true
  ) into v_has_provider_rules;

  if v_has_provider_rules then
    select exists (
      select 1
      from public.availability_rules ar
      where ar.clinic_id = p_clinic_id
        and ar.location_id = p_location_id
        and ar.provider_id = p_provider_id
        and ar.day_of_week = v_dow
        and ar.is_active = true
        and v_local_start::time >= ar.start_local_time
        and v_local_end::time <= ar.end_local_time
    ) into v_ok;
  else
    select exists (
      select 1
      from public.availability_rules ar
      where ar.clinic_id = p_clinic_id
        and ar.location_id = p_location_id
        and ar.provider_id is null
        and ar.day_of_week = v_dow
        and ar.is_active = true
        and v_local_start::time >= ar.start_local_time
        and v_local_end::time <= ar.end_local_time
    ) into v_ok;
  end if;

  return coalesce(v_ok, false);
end;
$$;

-- ---------------------------------------------------------------------------
-- Expire stale holds & release their resource reservations
-- ---------------------------------------------------------------------------
create or replace function public.expire_stale_booking_holds(
  p_clinic_id uuid default null
)
returns integer
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_now timestamptz := clock_timestamp();
  v_hold record;
  v_count integer := 0;
begin
  for v_hold in
    select bh.id as hold_id,
           bh.clinic_id,
           bh.appointment_id,
           a.location_id,
           a.patient_id,
           a.reference_code
    from public.booking_holds bh
    join public.appointments a
      on a.clinic_id = bh.clinic_id and a.id = bh.appointment_id
    where bh.status = 'active'
      and bh.expires_at <= v_now
      and (p_clinic_id is null or bh.clinic_id = p_clinic_id)
    for update of bh skip locked
  loop
    update public.booking_holds
       set status = 'expired',
           resolved_at = v_now,
           decision_reason = coalesce(decision_reason, 'Hold expired prior to confirmation')
     where id = v_hold.hold_id;

    update public.resource_reservations
       set released_at = v_now
     where clinic_id = v_hold.clinic_id
       and appointment_id = v_hold.appointment_id
       and released_at is null;

    update public.appointments
       set follow_up_required = true,
           version = version + 1
     where clinic_id = v_hold.clinic_id
       and id = v_hold.appointment_id;

    insert into public.appointment_events (
      clinic_id, appointment_id, event_type, from_status, to_status, actor_type, reason
    ) values (
      v_hold.clinic_id,
      v_hold.appointment_id,
      'hold_expired',
      'requested',
      'requested',
      'system',
      'Review hold expired; slot released and flagged for staff follow-up'
    );

    insert into public.support_cases (
      clinic_id, location_id, patient_id, appointment_id, case_type, urgency, status, summary
    )
    select
      v_hold.clinic_id,
      v_hold.location_id,
      v_hold.patient_id,
      v_hold.appointment_id,
      'hold_followup',
      'normal',
      'open',
      'Hold expired for specialized request ' || v_hold.reference_code || '; follow up to offer a fresh slot.'
    where not exists (
      select 1
      from public.support_cases sc
      where sc.clinic_id = v_hold.clinic_id
        and sc.appointment_id = v_hold.appointment_id
        and sc.case_type = 'hold_followup'
        and sc.status in ('open', 'assigned')
    );

    v_count := v_count + 1;
  end loop;

  return v_count;
end;
$$;

-- ---------------------------------------------------------------------------
-- Create booking or specialized request atomically
-- ---------------------------------------------------------------------------
create or replace function public.create_booking_transaction(
  p_clinic_id uuid,
  p_location_id uuid,
  p_service_id uuid,
  p_starts_at timestamptz,
  p_source text,
  p_idempotency_key text,
  p_request_hash text,
  p_patient_first_name text,
  p_patient_last_name text,
  p_patient_email text,
  p_patient_phone text,
  p_preferred_language text default 'en',
  p_provider_id uuid default null,
  p_chair_id uuid default null,
  p_patient_notes text default '',
  p_actor_user_id uuid default null,
  p_bypass_notice boolean default false
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_now timestamptz;
  v_clinic record;
  v_service record;
  v_existing_idem record;
  v_ends_at timestamptz;
  v_occupied_until timestamptz;
  v_occupied_range tstzrange;
  v_provider_id uuid;
  v_chair_id uuid;
  v_patient_id uuid;
  v_appointment_id uuid;
  v_reference_code text;
  v_status text;
  v_reservation_kind text;
  v_hold_expires_at timestamptz := null;
  v_hold_hours integer;
  v_email_norm text := nullif(lower(trim(coalesce(p_patient_email, ''))), '');
  v_phone_clean text := nullif(trim(coalesce(p_patient_phone, '')), '');
  v_response jsonb;
begin
  if p_source not in ('website', 'chat', 'staff_phone', 'walk_in') then
    return jsonb_build_object('ok', false, 'code', 'INVALID_SOURCE', 'message', 'Unsupported booking source.');
  end if;

  if v_email_norm is null and v_phone_clean is null then
    return jsonb_build_object('ok', false, 'code', 'MISSING_CONTACT', 'message', 'Email or phone is required.');
  end if;

  -- Serialize schedule mutations per clinic
  perform pg_advisory_xact_lock(hashtext(p_clinic_id::text || ':schedule'));
  v_now := clock_timestamp();

  -- Check idempotency key
  if coalesce(trim(p_idempotency_key), '') <> '' then
    select * into v_existing_idem
    from public.idempotency_keys ik
    where ik.clinic_id = p_clinic_id
      and ik.scope = 'create_booking'
      and ik.idempotency_key = p_idempotency_key;

    if found then
      if v_existing_idem.request_hash <> p_request_hash then
        return jsonb_build_object(
          'ok', false,
          'code', 'IDEMPOTENCY_CONFLICT',
          'message', 'Idempotency key was already used for a different request.'
        );
      end if;
      return v_existing_idem.response_payload;
    end if;
  end if;

  -- Expire stale holds before evaluating slot availability
  perform public.expire_stale_booking_holds(p_clinic_id);

  -- Load clinic settings
  select * into v_clinic
  from public.clinics
  where id = p_clinic_id;

  if not found then
    return jsonb_build_object('ok', false, 'code', 'CLINIC_NOT_FOUND', 'message', 'Clinic not found.');
  end if;

  if p_source in ('website', 'chat') and not v_clinic.online_booking_enabled then
    return jsonb_build_object('ok', false, 'code', 'ONLINE_BOOKING_DISABLED', 'message', 'Online booking is currently paused.');
  end if;

  -- Load active service scoped to clinic
  select * into v_service
  from public.services s
  where s.clinic_id = p_clinic_id
    and s.id = p_service_id
    and s.is_active = true;

  if not found then
    return jsonb_build_object('ok', false, 'code', 'SERVICE_NOT_FOUND', 'message', 'Bookable service not found.');
  end if;

  v_ends_at := p_starts_at + make_interval(mins => v_service.duration_minutes);
  v_occupied_until := v_ends_at + make_interval(mins => v_service.buffer_minutes);
  v_occupied_range := tstzrange(p_starts_at, v_occupied_until, '[)');

  -- Validate notice & horizon for self-serve flows
  if not p_bypass_notice then
    if p_starts_at < (v_now + make_interval(mins => v_service.min_notice_minutes)) then
      return jsonb_build_object(
        'ok', false,
        'code', 'INSUFFICIENT_NOTICE',
        'message', 'Selected time does not meet the minimum notice requirement.'
      );
    end if;

    if p_starts_at > (v_now + make_interval(days => v_clinic.booking_horizon_days)) then
      return jsonb_build_object(
        'ok', false,
        'code', 'OUTSIDE_HORIZON',
        'message', 'Selected time is outside the clinic booking horizon.'
      );
    end if;
  end if;

  -- Compute hold deadline for staff_review services
  if v_service.booking_mode = 'staff_review' then
    v_hold_hours := coalesce(v_service.review_hold_hours_override, v_clinic.review_hold_hours);
    v_hold_expires_at := least(
      v_now + make_interval(hours => v_hold_hours),
      p_starts_at - make_interval(mins => v_clinic.review_cutoff_minutes)
    );

    if v_hold_expires_at <= v_now then
      return jsonb_build_object(
        'ok', false,
        'code', 'HOLD_WINDOW_PASSED',
        'message', 'Selected slot is too close to the review cutoff deadline.'
      );
    end if;

    v_status := 'requested';
    v_reservation_kind := 'hold';
  else
    v_status := 'confirmed';
    v_reservation_kind := 'appointment';
  end if;

  -- Check location-wide closures
  if exists (
    select 1
    from public.availability_exceptions ae
    where ae.clinic_id = p_clinic_id
      and ae.location_id = p_location_id
      and ae.kind in ('closure', 'block')
      and ae.provider_id is null
      and ae.resource_id is null
      and tstzrange(ae.starts_at, ae.ends_at, '[)') && v_occupied_range
  ) then
    return jsonb_build_object('ok', false, 'code', 'SLOT_CONFLICT', 'message', 'Clinic is closed during the selected time.');
  end if;

  -- Select eligible provider
  select p.id into v_provider_id
  from public.providers p
  join public.provider_services ps
    on ps.clinic_id = p.clinic_id and ps.provider_id = p.id
  where p.clinic_id = p_clinic_id
    and p.location_id = p_location_id
    and p.is_active = true
    and ps.service_id = p_service_id
    and (p_provider_id is null or p.id = p_provider_id)
    and public.is_within_operating_hours(p_clinic_id, p_location_id, p.id, v_clinic.timezone, p_starts_at, v_ends_at)
    and not exists (
      select 1 from public.availability_exceptions ae
      where ae.clinic_id = p_clinic_id
        and ae.location_id = p_location_id
        and ae.kind in ('closure', 'block')
        and ae.provider_id = p.id
        and tstzrange(ae.starts_at, ae.ends_at, '[)') && v_occupied_range
    )
    and not exists (
      select 1 from public.resource_reservations rr
      where rr.clinic_id = p_clinic_id
        and rr.resource_kind = 'provider'
        and rr.resource_id = p.id
        and rr.released_at is null
        and rr.occupied_range && v_occupied_range
    )
  order by p.created_at asc
  limit 1;

  if v_provider_id is null then
    return jsonb_build_object('ok', false, 'code', 'SLOT_CONFLICT', 'message', 'No eligible provider is available at the selected time.');
  end if;

  -- Select eligible chair/room
  select r.id into v_chair_id
  from public.resources r
  where r.clinic_id = p_clinic_id
    and r.location_id = p_location_id
    and r.is_active = true
    and (p_chair_id is null or r.id = p_chair_id)
    and not exists (
      select 1 from public.availability_exceptions ae
      where ae.clinic_id = p_clinic_id
        and ae.location_id = p_location_id
        and ae.kind in ('closure', 'block')
        and ae.resource_id = r.id
        and tstzrange(ae.starts_at, ae.ends_at, '[)') && v_occupied_range
    )
    and not exists (
      select 1 from public.resource_reservations rr
      where rr.clinic_id = p_clinic_id
        and rr.resource_kind = 'chair'
        and rr.resource_id = r.id
        and rr.released_at is null
        and rr.occupied_range && v_occupied_range
    )
  order by r.code asc
  limit 1;

  if v_chair_id is null then
    return jsonb_build_object('ok', false, 'code', 'SLOT_CONFLICT', 'message', 'No operatory room or chair is available at the selected time.');
  end if;

  -- Execute atomic write block catching exclusion conflicts
  begin
    -- Find or create synthetic/patient contact record within clinic
    select pc.patient_id into v_patient_id
    from public.patient_contacts pc
    join public.patients pt on pt.clinic_id = pc.clinic_id and pt.id = pc.patient_id
    where pc.clinic_id = p_clinic_id
      and pt.merged_into_patient_id is null
      and (
        (v_email_norm is not null and pc.email_normalized = v_email_norm)
        or (v_phone_clean is not null and pc.phone_e164 = v_phone_clean)
      )
    order by pc.created_at asc
    limit 1;

    if v_patient_id is null then
      insert into public.patients (clinic_id, first_name, last_name, preferred_language)
      values (p_clinic_id, trim(p_patient_first_name), trim(p_patient_last_name), coalesce(p_preferred_language, 'en'))
      returning id into v_patient_id;

      insert into public.patient_contacts (clinic_id, patient_id, email_normalized, phone_e164, is_primary)
      values (p_clinic_id, v_patient_id, v_email_norm, v_phone_clean, true);

      insert into public.contact_preferences (clinic_id, patient_id, email_opt_in, sms_opt_in, preferred_channel)
      values (
        p_clinic_id,
        v_patient_id,
        v_email_norm is not null,
        false,
        case when v_email_norm is not null then 'email' else 'phone' end
      );
    end if;

    v_reference_code := public.generate_reference_code();
    while exists (
      select 1 from public.appointments a where a.clinic_id = p_clinic_id and a.reference_code = v_reference_code
    ) loop
      v_reference_code := public.generate_reference_code();
    end loop;

    insert into public.appointments (
      clinic_id, location_id, reference_code, patient_id, service_id, provider_id, chair_id,
      status, source, starts_at, ends_at, occupied_until, timezone, patient_notes
    ) values (
      p_clinic_id, p_location_id, v_reference_code, v_patient_id, p_service_id, v_provider_id, v_chair_id,
      v_status, p_source, p_starts_at, v_ends_at, v_occupied_until, v_clinic.timezone, coalesce(p_patient_notes, '')
    ) returning id into v_appointment_id;

    if v_service.booking_mode = 'staff_review' then
      insert into public.booking_holds (clinic_id, appointment_id, status, expires_at)
      values (p_clinic_id, v_appointment_id, 'active', v_hold_expires_at);
    end if;

    -- Reserve BOTH provider and chair atomically under exclusion constraint
    insert into public.resource_reservations (
      clinic_id, appointment_id, reservation_kind, resource_kind, resource_id, occupied_range
    ) values
      (p_clinic_id, v_appointment_id, v_reservation_kind, 'provider', v_provider_id, v_occupied_range),
      (p_clinic_id, v_appointment_id, v_reservation_kind, 'chair', v_chair_id, v_occupied_range);

    insert into public.appointment_events (
      clinic_id, appointment_id, event_type, from_status, to_status, actor_type, actor_user_id, metadata
    ) values (
      p_clinic_id,
      v_appointment_id,
      case when v_status = 'confirmed' then 'confirmed_auto' else 'request_created' end,
      null,
      v_status,
      case when p_source = 'chat' then 'ai_agent' when p_source in ('staff_phone', 'walk_in') then 'staff' else 'patient' end,
      p_actor_user_id,
      jsonb_build_object('service_key', v_service.service_key, 'hold_expires_at', v_hold_expires_at)
    );

    if v_email_norm is not null then
      insert into public.notification_jobs (
        clinic_id, appointment_id, template_key, recipient_email, idempotency_key, appointment_version, payload
      ) values (
        p_clinic_id,
        v_appointment_id,
        case when v_status = 'confirmed' then 'booking_confirmed' else 'request_received' end,
        v_email_norm,
        'appt:' || v_appointment_id::text || ':v1:' || v_status,
        1,
        jsonb_build_object(
          'reference_code', v_reference_code,
          'starts_at', p_starts_at,
          'timezone', v_clinic.timezone,
          'hold_expires_at', v_hold_expires_at
        )
      );
    end if;

    v_response := jsonb_build_object(
      'ok', true,
      'appointment_id', v_appointment_id,
      'reference_code', v_reference_code,
      'status', v_status,
      'booking_mode', v_service.booking_mode,
      'starts_at', p_starts_at,
      'ends_at', v_ends_at,
      'occupied_until', v_occupied_until,
      'timezone', v_clinic.timezone,
      'provider_id', v_provider_id,
      'chair_id', v_chair_id,
      'patient_id', v_patient_id,
      'hold_expires_at', v_hold_expires_at
    );

    if coalesce(trim(p_idempotency_key), '') <> '' then
      insert into public.idempotency_keys (
        clinic_id, scope, idempotency_key, request_hash, status, appointment_id, response_payload
      ) values (
        p_clinic_id, 'create_booking', p_idempotency_key, p_request_hash, 'completed', v_appointment_id, v_response
      );
    end if;

    return v_response;
  exception
    when exclusion_violation then
      return jsonb_build_object(
        'ok', false,
        'code', 'SLOT_CONFLICT',
        'message', 'The selected slot was just taken. Please pick another available time.'
      );
  end;
end;
$$;

-- ---------------------------------------------------------------------------
-- Approve a specialized treatment hold atomically
-- ---------------------------------------------------------------------------
create or replace function public.approve_booking_hold(
  p_clinic_id uuid,
  p_appointment_id uuid,
  p_actor_user_id uuid,
  p_idempotency_key text,
  p_request_hash text,
  p_decision_reason text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_now timestamptz;
  v_existing_idem record;
  v_appt record;
  v_hold record;
  v_email text;
  v_response jsonb;
begin
  perform pg_advisory_xact_lock(hashtext(p_clinic_id::text || ':schedule'));
  v_now := clock_timestamp();

  if coalesce(trim(p_idempotency_key), '') <> '' then
    select * into v_existing_idem
    from public.idempotency_keys ik
    where ik.clinic_id = p_clinic_id
      and ik.scope = 'approve_hold'
      and ik.idempotency_key = p_idempotency_key;

    if found then
      if v_existing_idem.request_hash <> p_request_hash then
        return jsonb_build_object('ok', false, 'code', 'IDEMPOTENCY_CONFLICT', 'message', 'Idempotency key mismatch.');
      end if;
      return v_existing_idem.response_payload;
    end if;
  end if;

  select * into v_appt
  from public.appointments a
  where a.clinic_id = p_clinic_id and a.id = p_appointment_id
  for update;

  if not found then
    return jsonb_build_object('ok', false, 'code', 'NOT_FOUND', 'message', 'Appointment not found.');
  end if;

  if v_appt.status <> 'requested' then
    return jsonb_build_object('ok', false, 'code', 'INVALID_STATE', 'message', 'Only requested appointments can be approved.');
  end if;

  select * into v_hold
  from public.booking_holds bh
  where bh.clinic_id = p_clinic_id and bh.appointment_id = p_appointment_id
  for update;

  if not found or v_hold.status <> 'active' then
    return jsonb_build_object('ok', false, 'code', 'HOLD_EXPIRED', 'message', 'Hold is no longer active; reserve a fresh slot before confirming.');
  end if;

  -- Check DB clock after lock acquisition
  if v_hold.expires_at <= v_now then
    update public.booking_holds
       set status = 'expired',
           resolved_at = v_now,
           decision_reason = 'Expired prior to staff approval'
     where id = v_hold.id;

    update public.resource_reservations
       set released_at = v_now
     where clinic_id = p_clinic_id
       and appointment_id = p_appointment_id
       and released_at is null;

    update public.appointments
       set follow_up_required = true,
           version = version + 1
     where id = v_appt.id;

    insert into public.appointment_events (
      clinic_id, appointment_id, event_type, from_status, to_status, actor_type, actor_user_id, reason
    ) values (
      p_clinic_id, p_appointment_id, 'hold_expired', 'requested', 'requested', 'system', p_actor_user_id,
      'Hold expired before approval completed'
    );

    return jsonb_build_object(
      'ok', false,
      'code', 'HOLD_EXPIRED',
      'message', 'Hold has expired and the slot was released. Offer or reserve a fresh time before confirming.'
    );
  end if;

  update public.booking_holds
     set status = 'converted',
         resolved_at = v_now,
         resolved_by_user_id = p_actor_user_id,
         decision_reason = coalesce(p_decision_reason, '')
   where id = v_hold.id;

  update public.resource_reservations
     set reservation_kind = 'appointment'
   where clinic_id = p_clinic_id
     and appointment_id = p_appointment_id
     and released_at is null;

  update public.appointments
     set status = 'confirmed',
         follow_up_required = false,
         version = version + 1
   where id = v_appt.id;

  insert into public.appointment_events (
    clinic_id, appointment_id, event_type, from_status, to_status, actor_type, actor_user_id, reason
  ) values (
    p_clinic_id, p_appointment_id, 'hold_approved', 'requested', 'confirmed', 'staff', p_actor_user_id, coalesce(p_decision_reason, '')
  );

  select pc.email_normalized into v_email
  from public.patient_contacts pc
  where pc.clinic_id = p_clinic_id and pc.patient_id = v_appt.patient_id and pc.email_normalized is not null
  order by pc.is_primary desc, pc.created_at asc
  limit 1;

  if v_email is not null then
    insert into public.notification_jobs (
      clinic_id, appointment_id, template_key, recipient_email, idempotency_key, appointment_version, payload
    ) values (
      p_clinic_id,
      p_appointment_id,
      'booking_confirmed',
      v_email,
      'appt:' || p_appointment_id::text || ':v' || (v_appt.version + 1)::text || ':confirmed',
      v_appt.version + 1,
      jsonb_build_object('reference_code', v_appt.reference_code, 'starts_at', v_appt.starts_at, 'timezone', v_appt.timezone)
    );
  end if;

  v_response := jsonb_build_object(
    'ok', true,
    'appointment_id', v_appt.id,
    'reference_code', v_appt.reference_code,
    'status', 'confirmed',
    'version', v_appt.version + 1
  );

  if coalesce(trim(p_idempotency_key), '') <> '' then
    insert into public.idempotency_keys (
      clinic_id, scope, idempotency_key, request_hash, status, appointment_id, response_payload
    ) values (
      p_clinic_id, 'approve_hold', p_idempotency_key, p_request_hash, 'completed', p_appointment_id, v_response
    );
  end if;

  return v_response;
end;
$$;

-- ---------------------------------------------------------------------------
-- Decline a specialized treatment hold
-- ---------------------------------------------------------------------------
create or replace function public.decline_booking_hold(
  p_clinic_id uuid,
  p_appointment_id uuid,
  p_actor_user_id uuid,
  p_decision_reason text
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_now timestamptz;
  v_appt record;
  v_email text;
begin
  perform pg_advisory_xact_lock(hashtext(p_clinic_id::text || ':schedule'));
  v_now := clock_timestamp();

  select * into v_appt
  from public.appointments a
  where a.clinic_id = p_clinic_id and a.id = p_appointment_id
  for update;

  if not found then
    return jsonb_build_object('ok', false, 'code', 'NOT_FOUND', 'message', 'Appointment not found.');
  end if;

  if v_appt.status <> 'requested' then
    return jsonb_build_object('ok', false, 'code', 'INVALID_STATE', 'message', 'Only requested appointments can be declined.');
  end if;

  update public.booking_holds
     set status = 'released',
         resolved_at = v_now,
         resolved_by_user_id = p_actor_user_id,
         decision_reason = coalesce(p_decision_reason, '')
   where clinic_id = p_clinic_id
     and appointment_id = p_appointment_id
     and status = 'active';

  update public.resource_reservations
     set released_at = v_now
   where clinic_id = p_clinic_id
     and appointment_id = p_appointment_id
     and released_at is null;

  update public.appointments
     set status = 'declined',
         cancellation_reason = coalesce(p_decision_reason, ''),
         follow_up_required = false,
         version = version + 1
   where id = v_appt.id;

  insert into public.appointment_events (
    clinic_id, appointment_id, event_type, from_status, to_status, actor_type, actor_user_id, reason
  ) values (
    p_clinic_id, p_appointment_id, 'hold_declined', 'requested', 'declined', 'staff', p_actor_user_id, coalesce(p_decision_reason, '')
  );

  select pc.email_normalized into v_email
  from public.patient_contacts pc
  where pc.clinic_id = p_clinic_id and pc.patient_id = v_appt.patient_id and pc.email_normalized is not null
  order by pc.is_primary desc, pc.created_at asc
  limit 1;

  if v_email is not null then
    insert into public.notification_jobs (
      clinic_id, appointment_id, template_key, recipient_email, idempotency_key, appointment_version, payload
    ) values (
      p_clinic_id,
      p_appointment_id,
      'request_declined',
      v_email,
      'appt:' || p_appointment_id::text || ':v' || (v_appt.version + 1)::text || ':declined',
      v_appt.version + 1,
      jsonb_build_object('reference_code', v_appt.reference_code)
    );
  end if;

  return jsonb_build_object(
    'ok', true,
    'appointment_id', v_appt.id,
    'reference_code', v_appt.reference_code,
    'status', 'declined',
    'version', v_appt.version + 1
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- Reschedule an appointment atomically (keeps original on conflict)
-- ---------------------------------------------------------------------------
create or replace function public.reschedule_appointment_transaction(
  p_clinic_id uuid,
  p_appointment_id uuid,
  p_expected_version integer,
  p_new_starts_at timestamptz,
  p_actor_type text,
  p_actor_user_id uuid default null,
  p_new_provider_id uuid default null,
  p_new_chair_id uuid default null,
  p_reason text default '',
  p_idempotency_key text default null,
  p_request_hash text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_now timestamptz;
  v_existing_idem record;
  v_appt record;
  v_service record;
  v_clinic record;
  v_new_ends_at timestamptz;
  v_new_occupied_until timestamptz;
  v_new_range tstzrange;
  v_provider_id uuid;
  v_chair_id uuid;
  v_new_status text;
  v_res_kind text;
  v_email text;
  v_response jsonb;
begin
  perform pg_advisory_xact_lock(hashtext(p_clinic_id::text || ':schedule'));
  v_now := clock_timestamp();

  if coalesce(trim(p_idempotency_key), '') <> '' then
    select * into v_existing_idem
    from public.idempotency_keys ik
    where ik.clinic_id = p_clinic_id
      and ik.scope = 'reschedule_appointment'
      and ik.idempotency_key = p_idempotency_key;

    if found then
      if v_existing_idem.request_hash <> p_request_hash then
        return jsonb_build_object('ok', false, 'code', 'IDEMPOTENCY_CONFLICT', 'message', 'Idempotency key mismatch.');
      end if;
      return v_existing_idem.response_payload;
    end if;
  end if;

  perform public.expire_stale_booking_holds(p_clinic_id);

  select * into v_appt
  from public.appointments a
  where a.clinic_id = p_clinic_id and a.id = p_appointment_id
  for update;

  if not found then
    return jsonb_build_object('ok', false, 'code', 'NOT_FOUND', 'message', 'Appointment not found.');
  end if;

  if v_appt.version <> p_expected_version then
    return jsonb_build_object('ok', false, 'code', 'VERSION_CONFLICT', 'message', 'Appointment was updated by another request.');
  end if;

  if v_appt.status not in ('confirmed', 'requested') then
    return jsonb_build_object('ok', false, 'code', 'INVALID_STATE', 'message', 'Cannot reschedule appointment in status ' || v_appt.status || '.');
  end if;

  select * into v_clinic from public.clinics where id = p_clinic_id;
  select * into v_service from public.services where clinic_id = p_clinic_id and id = v_appt.service_id;

  v_new_ends_at := p_new_starts_at + make_interval(mins => v_service.duration_minutes);
  v_new_occupied_until := v_new_ends_at + make_interval(mins => v_service.buffer_minutes);
  v_new_range := tstzrange(p_new_starts_at, v_new_occupied_until, '[)');

  -- Check clinic closures
  if exists (
    select 1
    from public.availability_exceptions ae
    where ae.clinic_id = p_clinic_id
      and ae.location_id = v_appt.location_id
      and ae.kind in ('closure', 'block')
      and ae.provider_id is null
      and ae.resource_id is null
      and tstzrange(ae.starts_at, ae.ends_at, '[)') && v_new_range
  ) then
    return jsonb_build_object('ok', false, 'code', 'SLOT_CONFLICT', 'message', 'Clinic is closed during the requested reschedule time.');
  end if;

  -- Pick provider (excluding this appointment's own current reservation)
  select p.id into v_provider_id
  from public.providers p
  join public.provider_services ps on ps.clinic_id = p.clinic_id and ps.provider_id = p.id
  where p.clinic_id = p_clinic_id
    and p.location_id = v_appt.location_id
    and p.is_active = true
    and ps.service_id = v_service.id
    and (coalesce(p_new_provider_id, v_appt.provider_id) = p.id or p_new_provider_id is null)
    and public.is_within_operating_hours(p_clinic_id, v_appt.location_id, p.id, v_clinic.timezone, p_new_starts_at, v_new_ends_at)
    and not exists (
      select 1 from public.availability_exceptions ae
      where ae.clinic_id = p_clinic_id and ae.location_id = v_appt.location_id
        and ae.kind in ('closure', 'block') and ae.provider_id = p.id
        and tstzrange(ae.starts_at, ae.ends_at, '[)') && v_new_range
    )
    and not exists (
      select 1 from public.resource_reservations rr
      where rr.clinic_id = p_clinic_id
        and rr.resource_kind = 'provider'
        and rr.resource_id = p.id
        and rr.released_at is null
        and coalesce(rr.appointment_id, '00000000-0000-0000-0000-000000000000'::uuid) <> p_appointment_id
        and rr.occupied_range && v_new_range
    )
  order by (p.id = coalesce(p_new_provider_id, v_appt.provider_id)) desc, p.created_at asc
  limit 1;

  if v_provider_id is null then
    return jsonb_build_object('ok', false, 'code', 'SLOT_CONFLICT', 'message', 'No eligible provider available at the requested reschedule time.');
  end if;

  -- Pick chair (excluding this appointment's own current reservation)
  select r.id into v_chair_id
  from public.resources r
  where r.clinic_id = p_clinic_id
    and r.location_id = v_appt.location_id
    and r.is_active = true
    and (p_new_chair_id is null or r.id = p_new_chair_id)
    and not exists (
      select 1 from public.availability_exceptions ae
      where ae.clinic_id = p_clinic_id and ae.location_id = v_appt.location_id
        and ae.kind in ('closure', 'block') and ae.resource_id = r.id
        and tstzrange(ae.starts_at, ae.ends_at, '[)') && v_new_range
    )
    and not exists (
      select 1 from public.resource_reservations rr
      where rr.clinic_id = p_clinic_id
        and rr.resource_kind = 'chair'
        and rr.resource_id = r.id
        and rr.released_at is null
        and coalesce(rr.appointment_id, '00000000-0000-0000-0000-000000000000'::uuid) <> p_appointment_id
        and rr.occupied_range && v_new_range
    )
  order by (r.id = coalesce(p_new_chair_id, v_appt.chair_id)) desc, r.code asc
  limit 1;

  if v_chair_id is null then
    return jsonb_build_object('ok', false, 'code', 'SLOT_CONFLICT', 'message', 'No chair available at the requested reschedule time.');
  end if;

  v_new_status := v_appt.status;
  v_res_kind := case when v_new_status = 'requested' then 'hold' else 'appointment' end;

  -- Atomic swap inside subtransaction: if exclusion_violation occurs, original stays intact
  begin
    update public.resource_reservations
       set released_at = v_now
     where clinic_id = p_clinic_id
       and appointment_id = p_appointment_id
       and released_at is null;

    insert into public.resource_reservations (
      clinic_id, appointment_id, reservation_kind, resource_kind, resource_id, occupied_range
    ) values
      (p_clinic_id, p_appointment_id, v_res_kind, 'provider', v_provider_id, v_new_range),
      (p_clinic_id, p_appointment_id, v_res_kind, 'chair', v_chair_id, v_new_range);

    update public.appointments
       set starts_at = p_new_starts_at,
           ends_at = v_new_ends_at,
           occupied_until = v_new_occupied_until,
           provider_id = v_provider_id,
           chair_id = v_chair_id,
           reconciliation_required = false,
           version = version + 1
     where id = p_appointment_id;

    insert into public.appointment_events (
      clinic_id, appointment_id, event_type, from_status, to_status, actor_type, actor_user_id, reason, metadata
    ) values (
      p_clinic_id,
      p_appointment_id,
      'rescheduled',
      v_appt.status,
      v_new_status,
      p_actor_type,
      p_actor_user_id,
      coalesce(p_reason, ''),
      jsonb_build_object(
        'previous_starts_at', v_appt.starts_at,
        'new_starts_at', p_new_starts_at,
        'previous_provider_id', v_appt.provider_id,
        'new_provider_id', v_provider_id
      )
    );

    select pc.email_normalized into v_email
    from public.patient_contacts pc
    where pc.clinic_id = p_clinic_id and pc.patient_id = v_appt.patient_id and pc.email_normalized is not null
    order by pc.is_primary desc, pc.created_at asc
    limit 1;

    if v_email is not null then
      insert into public.notification_jobs (
        clinic_id, appointment_id, template_key, recipient_email, idempotency_key, appointment_version, payload
      ) values (
        p_clinic_id,
        p_appointment_id,
        'booking_rescheduled',
        v_email,
        'appt:' || p_appointment_id::text || ':v' || (v_appt.version + 1)::text || ':rescheduled',
        v_appt.version + 1,
        jsonb_build_object('reference_code', v_appt.reference_code, 'starts_at', p_new_starts_at, 'timezone', v_clinic.timezone)
      );
    end if;

    v_response := jsonb_build_object(
      'ok', true,
      'appointment_id', v_appt.id,
      'reference_code', v_appt.reference_code,
      'status', v_new_status,
      'starts_at', p_new_starts_at,
      'ends_at', v_new_ends_at,
      'provider_id', v_provider_id,
      'chair_id', v_chair_id,
      'version', v_appt.version + 1
    );

    if coalesce(trim(p_idempotency_key), '') <> '' then
      insert into public.idempotency_keys (
        clinic_id, scope, idempotency_key, request_hash, status, appointment_id, response_payload
      ) values (
        p_clinic_id, 'reschedule_appointment', p_idempotency_key, p_request_hash, 'completed', p_appointment_id, v_response
      );
    end if;

    return v_response;
  exception
    when exclusion_violation then
      return jsonb_build_object(
        'ok', false,
        'code', 'SLOT_CONFLICT',
        'message', 'Target slot conflicts with another booking; original appointment remains unchanged.'
      );
  end;
end;
$$;

-- ---------------------------------------------------------------------------
-- Cancel appointment & release resources
-- ---------------------------------------------------------------------------
create or replace function public.cancel_appointment_transaction(
  p_clinic_id uuid,
  p_appointment_id uuid,
  p_expected_version integer,
  p_actor_type text,
  p_actor_user_id uuid default null,
  p_reason text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_now timestamptz;
  v_appt record;
  v_email text;
begin
  perform pg_advisory_xact_lock(hashtext(p_clinic_id::text || ':schedule'));
  v_now := clock_timestamp();

  select * into v_appt
  from public.appointments a
  where a.clinic_id = p_clinic_id and a.id = p_appointment_id
  for update;

  if not found then
    return jsonb_build_object('ok', false, 'code', 'NOT_FOUND', 'message', 'Appointment not found.');
  end if;

  if v_appt.version <> p_expected_version then
    return jsonb_build_object('ok', false, 'code', 'VERSION_CONFLICT', 'message', 'Appointment was updated by another request.');
  end if;

  if v_appt.status not in ('requested', 'confirmed') then
    return jsonb_build_object('ok', false, 'code', 'INVALID_STATE', 'message', 'Cannot cancel appointment in status ' || v_appt.status || '.');
  end if;

  update public.booking_holds
     set status = 'released',
         resolved_at = v_now,
         decision_reason = coalesce(p_reason, 'Cancelled')
   where clinic_id = p_clinic_id
     and appointment_id = p_appointment_id
     and status = 'active';

  update public.resource_reservations
     set released_at = v_now
   where clinic_id = p_clinic_id
     and appointment_id = p_appointment_id
     and released_at is null;

  update public.appointments
     set status = 'cancelled',
         cancellation_reason = coalesce(p_reason, ''),
         follow_up_required = false,
         reconciliation_required = false,
         version = version + 1
   where id = p_appointment_id;

  insert into public.appointment_events (
    clinic_id, appointment_id, event_type, from_status, to_status, actor_type, actor_user_id, reason
  ) values (
    p_clinic_id, p_appointment_id, 'cancelled', v_appt.status, 'cancelled', p_actor_type, p_actor_user_id, coalesce(p_reason, '')
  );

  select pc.email_normalized into v_email
  from public.patient_contacts pc
  where pc.clinic_id = p_clinic_id and pc.patient_id = v_appt.patient_id and pc.email_normalized is not null
  order by pc.is_primary desc, pc.created_at asc
  limit 1;

  if v_email is not null then
    insert into public.notification_jobs (
      clinic_id, appointment_id, template_key, recipient_email, idempotency_key, appointment_version, payload
    ) values (
      p_clinic_id,
      p_appointment_id,
      'booking_cancelled',
      v_email,
      'appt:' || p_appointment_id::text || ':v' || (v_appt.version + 1)::text || ':cancelled',
      v_appt.version + 1,
      jsonb_build_object('reference_code', v_appt.reference_code)
    );
  end if;

  return jsonb_build_object(
    'ok', true,
    'appointment_id', v_appt.id,
    'reference_code', v_appt.reference_code,
    'status', 'cancelled',
    'version', v_appt.version + 1
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- Create closure / block and flag overlapping active visits for reconciliation
-- ---------------------------------------------------------------------------
create or replace function public.create_availability_exception_and_flag(
  p_clinic_id uuid,
  p_location_id uuid,
  p_kind text,
  p_starts_at timestamptz,
  p_ends_at timestamptz,
  p_reason text default '',
  p_provider_id uuid default null,
  p_resource_id uuid default null,
  p_actor_user_id uuid default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_exception_id uuid;
  v_affected_ids uuid[];
  v_range tstzrange := tstzrange(p_starts_at, p_ends_at, '[)');
begin
  perform pg_advisory_xact_lock(hashtext(p_clinic_id::text || ':schedule'));

  insert into public.availability_exceptions (
    clinic_id, location_id, provider_id, resource_id, kind, starts_at, ends_at, reason, created_by_user_id
  ) values (
    p_clinic_id, p_location_id, p_provider_id, p_resource_id, p_kind, p_starts_at, p_ends_at, coalesce(p_reason, ''), p_actor_user_id
  ) returning id into v_exception_id;

  if p_kind in ('closure', 'block') then
    with flagged as (
      update public.appointments a
         set reconciliation_required = true,
             version = version + 1
       where a.clinic_id = p_clinic_id
         and a.location_id = p_location_id
         and a.status in ('confirmed', 'requested')
         and tstzrange(a.starts_at, a.ends_at, '[)') && v_range
         and (p_provider_id is null or a.provider_id = p_provider_id)
         and (p_resource_id is null or a.chair_id = p_resource_id)
       returning a.id, a.reference_code, a.patient_id
    )
    select coalesce(array_agg(id), array[]::uuid[]) into v_affected_ids from flagged;

    if array_length(v_affected_ids, 1) > 0 then
      insert into public.support_cases (
        clinic_id, location_id, appointment_id, case_type, urgency, status, summary
      )
      select
        p_clinic_id,
        p_location_id,
        a.id,
        'closure_reconcile',
        'urgent',
        'open',
        'Closure/block overlaps existing visit ' || a.reference_code || ': ' || coalesce(p_reason, 'Schedule change')
      from public.appointments a
      where a.id = any(v_affected_ids);
    end if;
  else
    v_affected_ids := array[]::uuid[];
  end if;

  return jsonb_build_object(
    'ok', true,
    'exception_id', v_exception_id,
    'affected_appointment_ids', v_affected_ids
  );
end;
$$;
