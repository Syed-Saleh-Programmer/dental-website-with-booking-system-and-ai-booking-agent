-- Migration 0006: Align verified Culver City hours & services, add provider-adapter settings,
-- SMS/email outbox channels, and automatic 24h/2h appointment reminder scheduling.

-- ---------------------------------------------------------------------------
-- 1. Verified 36-Hour Mon-Fri Schedule (culver-city)
--    Mon 9:00-18:00, Tue-Thu 8:00-17:00, Fri 8:00-13:00, Sat-Sun Closed
-- ---------------------------------------------------------------------------
delete from public.availability_rules
where clinic_id = '00000000-0000-4000-8000-000000000001'
  and provider_id is null
  and resource_id is null;

insert into public.availability_rules (
  clinic_id, location_id, provider_id, resource_id, day_of_week, start_local_time, end_local_time, is_active
) values
  ('00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000010', null, null, 1, '09:00:00'::time, '18:00:00'::time, true),
  ('00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000010', null, null, 2, '08:00:00'::time, '17:00:00'::time, true),
  ('00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000010', null, null, 3, '08:00:00'::time, '17:00:00'::time, true),
  ('00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000010', null, null, 4, '08:00:00'::time, '17:00:00'::time, true),
  ('00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000010', null, null, 5, '08:00:00'::time, '13:00:00'::time, true);

-- ---------------------------------------------------------------------------
-- 2. Expanded Service Catalog (Veneers/Lumineers, ZOOM Whitening, Implants, Crowns & Bridges, 20m Cosmetic Consult)
-- ---------------------------------------------------------------------------
update public.services
   set name = 'Porcelain Veneers & Lumineers Consultation'
 where clinic_id = '00000000-0000-4000-8000-000000000001'
   and service_key = 'veneers-consult';

update public.services
   set name = 'ZOOM In-Office Whitening'
 where clinic_id = '00000000-0000-4000-8000-000000000001'
   and service_key = 'teeth-whitening';

insert into public.services (
  id, clinic_id, service_key, name, category, booking_mode, duration_minutes, buffer_minutes, min_notice_minutes, sanity_service_slug, sort_order
) values
  ('00000000-0000-4000-8000-000000000309', '00000000-0000-4000-8000-000000000001', 'cosmetic-consult', '20-Min Cosmetic Smile Consultation', 'cosmetic', 'staff_review', 20, 10, 1440, 'cosmetic', 9),
  ('00000000-0000-4000-8000-000000000310', '00000000-0000-4000-8000-000000000001', 'dental-implants-consult', 'Dental Implants Consultation', 'general', 'staff_review', 60, 15, 1440, 'general', 10),
  ('00000000-0000-4000-8000-000000000311', '00000000-0000-4000-8000-000000000001', 'crowns-bridges-consult', 'Crowns & Bridges Consultation', 'general', 'staff_review', 45, 15, 1440, 'general', 11)
on conflict (clinic_id, service_key) do update
  set name = excluded.name,
      category = excluded.category,
      booking_mode = excluded.booking_mode,
      duration_minutes = excluded.duration_minutes,
      buffer_minutes = excluded.buffer_minutes,
      min_notice_minutes = excluded.min_notice_minutes,
      sanity_service_slug = excluded.sanity_service_slug,
      sort_order = excluded.sort_order;

insert into public.provider_services (clinic_id, provider_id, service_id)
select '00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000101', s.id
from public.services s
where s.clinic_id = '00000000-0000-4000-8000-000000000001'
on conflict (provider_id, service_id) do nothing;

-- ---------------------------------------------------------------------------
-- 3. Adapter Preferences, Front-Desk Alerts & Reminder Settings on clinics
-- ---------------------------------------------------------------------------
alter table public.clinics
  add column if not exists calendar_provider text not null default 'google'
    check (calendar_provider in ('google', 'none')),
  add column if not exists email_provider text not null default 'resend'
    check (email_provider in ('gmail', 'resend')),
  add column if not exists front_desk_alert_email text,
  add column if not exists front_desk_alert_phone text,
  add column if not exists sms_alerts_enabled boolean not null default false,
  add column if not exists sms_reminders_enabled boolean not null default false,
  add column if not exists reminder_hours_before integer[] not null default array[24, 2]::integer[],
  add column if not exists ical_feed_token_hash text;

-- ---------------------------------------------------------------------------
-- 4. Multi-channel Notification Outbox (Email + SMS)
-- ---------------------------------------------------------------------------
alter table public.notification_jobs
  alter column recipient_email drop not null,
  add column if not exists channel text not null default 'email'
    check (channel in ('email', 'sms')),
  add column if not exists recipient_phone text;

alter table public.notification_jobs
  drop constraint if exists notification_jobs_recipient_check;

alter table public.notification_jobs
  add constraint notification_jobs_recipient_check
  check (recipient_email is not null or recipient_phone is not null);

-- ---------------------------------------------------------------------------
-- 5. Automatic 24h & 2h Appointment Reminder Scheduling & Cancellation Trigger
-- ---------------------------------------------------------------------------
create or replace function public.sync_appointment_reminder_jobs()
returns trigger
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_clinic record;
  v_email text;
  v_phone text;
  v_email_opt_in boolean := true;
  v_sms_opt_in boolean := false;
  v_lead_hour integer;
  v_scheduled_for timestamptz;
begin
  -- Cancel superseded reminders on status change or version bump
  if tg_op = 'UPDATE' and (
    new.version is distinct from old.version
    or new.status is distinct from old.status
    or new.starts_at is distinct from old.starts_at
  ) then
    update public.notification_jobs
       set status = 'cancelled',
           last_error = 'Superseded by appointment update'
     where clinic_id = new.clinic_id
       and appointment_id = new.id
       and template_key = 'booking_reminder'
       and status = 'pending';
  end if;

  -- Only schedule reminders for active confirmed appointments in the future
  if new.status <> 'confirmed' or new.starts_at <= clock_timestamp() then
    return new;
  end if;

  if tg_op = 'UPDATE'
     and old.status = 'confirmed'
     and old.version = new.version
     and old.starts_at = new.starts_at then
    return new;
  end if;

  select * into v_clinic
  from public.clinics c
  where c.id = new.clinic_id;

  if not found then
    return new;
  end if;

  select pc.email_normalized, pc.phone_e164
    into v_email, v_phone
  from public.patient_contacts pc
  where pc.clinic_id = new.clinic_id
    and pc.patient_id = new.patient_id
  order by pc.is_primary desc, pc.created_at asc
  limit 1;

  select coalesce(cp.email_opt_in, true), coalesce(cp.sms_opt_in, false)
    into v_email_opt_in, v_sms_opt_in
  from public.contact_preferences cp
  where cp.clinic_id = new.clinic_id
    and cp.patient_id = new.patient_id
  limit 1;

  foreach v_lead_hour in array coalesce(v_clinic.reminder_hours_before, array[24, 2]::integer[])
  loop
    v_scheduled_for := new.starts_at - make_interval(hours => v_lead_hour);

    if v_scheduled_for > clock_timestamp() then
      if v_email is not null and v_email_opt_in then
        insert into public.notification_jobs (
          clinic_id, appointment_id, channel, template_key, recipient_email,
          idempotency_key, appointment_version, scheduled_for, payload
        ) values (
          new.clinic_id,
          new.id,
          'email',
          'booking_reminder',
          v_email,
          'appt:' || new.id::text || ':v' || new.version::text || ':reminder:' || v_lead_hour::text || 'h:email',
          new.version,
          v_scheduled_for,
          jsonb_build_object(
            'reference_code', new.reference_code,
            'starts_at', new.starts_at,
            'ends_at', new.ends_at,
            'timezone', new.timezone,
            'lead_hours', v_lead_hour
          )
        )
        on conflict (idempotency_key) do nothing;
      end if;

      if v_clinic.sms_reminders_enabled and v_phone is not null and v_sms_opt_in then
        insert into public.notification_jobs (
          clinic_id, appointment_id, channel, template_key, recipient_email, recipient_phone,
          idempotency_key, appointment_version, scheduled_for, payload
        ) values (
          new.clinic_id,
          new.id,
          'sms',
          'booking_reminder',
          null,
          v_phone,
          'appt:' || new.id::text || ':v' || new.version::text || ':reminder:' || v_lead_hour::text || 'h:sms',
          new.version,
          v_scheduled_for,
          jsonb_build_object(
            'reference_code', new.reference_code,
            'starts_at', new.starts_at,
            'timezone', new.timezone,
            'lead_hours', v_lead_hour
          )
        )
        on conflict (idempotency_key) do nothing;
      end if;
    end if;
  end loop;

  return new;
end;
$$;

drop trigger if exists trg_appointments_sync_reminders on public.appointments;

create trigger trg_appointments_sync_reminders
  after insert or update of status, starts_at, version on public.appointments
  for each row
  execute function public.sync_appointment_reminder_jobs();
