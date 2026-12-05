-- Migration 0001: Core Clinic, Scheduling, Patient, Knowledge, Notification, and Audit Schema
-- Scope: Culver City Family Dental Center (multi-clinic-ready via clinic_id scoping)

create extension if not exists pgcrypto with schema extensions;
create extension if not exists btree_gist with schema extensions;
create extension if not exists vector with schema extensions;

-- ---------------------------------------------------------------------------
-- 1. Clinics, Locations, Staff Memberships & Invitations
-- ---------------------------------------------------------------------------

create table public.clinics (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  timezone text not null default 'America/Los_Angeles',
  phone text not null,
  email text not null,
  address_line1 text not null,
  city text not null,
  state text not null,
  postal_code text not null,
  review_hold_hours integer not null default 24 check (review_hold_hours between 1 and 168),
  review_cutoff_minutes integer not null default 120 check (review_cutoff_minutes between 15 and 2880),
  booking_horizon_days integer not null default 60 check (booking_horizon_days between 1 and 365),
  slot_step_minutes integer not null default 15 check (slot_step_minutes in (5, 10, 15, 20, 30, 60)),
  online_booking_enabled boolean not null default true,
  ai_support_enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.locations (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics(id) on delete cascade,
  slug text not null,
  name text not null,
  timezone text not null default 'America/Los_Angeles',
  address_line1 text not null,
  city text not null,
  state text not null,
  postal_code text not null,
  phone text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (clinic_id, slug),
  unique (clinic_id, id)
);

create table public.staff_memberships (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('admin', 'manager', 'staff')),
  status text not null default 'active' check (status in ('active', 'revoked')),
  invited_by_user_id uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  revoked_at timestamptz,
  unique (clinic_id, user_id),
  unique (clinic_id, id)
);

create index idx_staff_memberships_user_active
  on public.staff_memberships (user_id, clinic_id)
  where status = 'active';

create table public.staff_invitations (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics(id) on delete cascade,
  email text not null,
  role text not null check (role in ('manager', 'staff')),
  token_hash text not null unique,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'revoked', 'expired')),
  invited_by_user_id uuid not null references auth.users(id),
  accepted_by_user_id uuid references auth.users(id),
  expires_at timestamptz not null,
  accepted_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_staff_invitations_clinic_status
  on public.staff_invitations (clinic_id, status, expires_at);

create unique index idx_staff_invitations_unique_pending
  on public.staff_invitations (clinic_id, lower(email))
  where status = 'pending';

-- ---------------------------------------------------------------------------
-- 2. Providers, Resources (Chairs/Rooms), and Services
-- ---------------------------------------------------------------------------

create table public.providers (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics(id) on delete cascade,
  location_id uuid not null,
  user_id uuid references auth.users(id),
  slug text not null,
  display_name text not null,
  credentials text not null default '',
  specialty text not null default '',
  languages text[] not null default array['en']::text[],
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (clinic_id, slug),
  unique (clinic_id, id),
  foreign key (clinic_id, location_id) references public.locations(clinic_id, id) on delete cascade
);

create table public.resources (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics(id) on delete cascade,
  location_id uuid not null,
  code text not null,
  name text not null,
  resource_type text not null check (resource_type in ('chair', 'room')),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (clinic_id, code),
  unique (clinic_id, id),
  foreign key (clinic_id, location_id) references public.locations(clinic_id, id) on delete cascade
);

create table public.services (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics(id) on delete cascade,
  service_key text not null,
  name text not null,
  category text not null check (category in ('general', 'cosmetic', 'tmj', 'technology', 'emergency')),
  booking_mode text not null check (booking_mode in ('auto_confirm', 'staff_review')),
  duration_minutes integer not null check (duration_minutes between 10 and 480),
  buffer_minutes integer not null default 15 check (buffer_minutes between 0 and 120),
  min_notice_minutes integer not null default 120 check (min_notice_minutes between 0 and 43200),
  review_hold_hours_override integer check (review_hold_hours_override is null or review_hold_hours_override between 1 and 168),
  requires_provider boolean not null default true,
  requires_chair boolean not null default true,
  sanity_service_slug text,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (clinic_id, service_key),
  unique (clinic_id, id)
);

create table public.provider_services (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics(id) on delete cascade,
  provider_id uuid not null,
  service_id uuid not null,
  created_at timestamptz not null default now(),
  unique (provider_id, service_id),
  foreign key (clinic_id, provider_id) references public.providers(clinic_id, id) on delete cascade,
  foreign key (clinic_id, service_id) references public.services(clinic_id, id) on delete cascade
);

-- ---------------------------------------------------------------------------
-- 3. Availability Rules & Exceptions
-- ---------------------------------------------------------------------------

create table public.availability_rules (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics(id) on delete cascade,
  location_id uuid not null,
  provider_id uuid,
  resource_id uuid,
  day_of_week integer not null check (day_of_week between 0 and 6),
  start_local_time time not null,
  end_local_time time not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (end_local_time > start_local_time),
  foreign key (clinic_id, location_id) references public.locations(clinic_id, id) on delete cascade,
  foreign key (clinic_id, provider_id) references public.providers(clinic_id, id) on delete cascade,
  foreign key (clinic_id, resource_id) references public.resources(clinic_id, id) on delete cascade
);

create index idx_availability_rules_lookup
  on public.availability_rules (clinic_id, location_id, day_of_week)
  where is_active = true;

create table public.availability_exceptions (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics(id) on delete cascade,
  location_id uuid not null,
  provider_id uuid,
  resource_id uuid,
  kind text not null check (kind in ('closure', 'block', 'extended_hours')),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  reason text not null default '',
  reconciled_at timestamptz,
  created_by_user_id uuid references auth.users(id),
  created_at timestamptz not null default now(),
  check (ends_at > starts_at),
  unique (clinic_id, id),
  foreign key (clinic_id, location_id) references public.locations(clinic_id, id) on delete cascade,
  foreign key (clinic_id, provider_id) references public.providers(clinic_id, id) on delete cascade,
  foreign key (clinic_id, resource_id) references public.resources(clinic_id, id) on delete cascade
);

create index idx_availability_exceptions_range
  on public.availability_exceptions (clinic_id, location_id, starts_at, ends_at);

-- ---------------------------------------------------------------------------
-- 4. Patients & Contact Preferences
-- ---------------------------------------------------------------------------

create table public.patients (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics(id) on delete cascade,
  first_name text not null,
  last_name text not null,
  preferred_language text not null default 'en' check (preferred_language in ('en', 'es', 'pt')),
  date_of_birth date,
  operational_notes text not null default '',
  merged_into_patient_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (clinic_id, id),
  foreign key (clinic_id, merged_into_patient_id) references public.patients(clinic_id, id)
);

create index idx_patients_clinic_name
  on public.patients (clinic_id, lower(last_name), lower(first_name));

create table public.patient_contacts (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics(id) on delete cascade,
  patient_id uuid not null,
  email_normalized text,
  phone_e164 text,
  email_verified_at timestamptz,
  phone_verified_at timestamptz,
  is_primary boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (email_normalized is not null or phone_e164 is not null),
  foreign key (clinic_id, patient_id) references public.patients(clinic_id, id) on delete cascade
);

create index idx_patient_contacts_email
  on public.patient_contacts (clinic_id, email_normalized)
  where email_normalized is not null;

create index idx_patient_contacts_phone
  on public.patient_contacts (clinic_id, phone_e164)
  where phone_e164 is not null;

create table public.contact_preferences (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics(id) on delete cascade,
  patient_id uuid not null,
  email_opt_in boolean not null default true,
  sms_opt_in boolean not null default false,
  preferred_channel text not null default 'email' check (preferred_channel in ('email', 'phone', 'sms')),
  updated_at timestamptz not null default now(),
  unique (clinic_id, patient_id),
  foreign key (clinic_id, patient_id) references public.patients(clinic_id, id) on delete cascade
);

-- ---------------------------------------------------------------------------
-- 5. Appointments, Holds, Resource Reservations (Exclusion), Events & Tokens
-- ---------------------------------------------------------------------------

create table public.appointments (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics(id) on delete cascade,
  location_id uuid not null,
  reference_code text not null,
  patient_id uuid not null,
  service_id uuid not null,
  provider_id uuid not null,
  chair_id uuid not null,
  status text not null check (status in (
    'requested', 'confirmed', 'arrived', 'completed', 'cancelled', 'declined', 'no_show'
  )),
  source text not null check (source in ('website', 'chat', 'staff_phone', 'walk_in')),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  occupied_until timestamptz not null,
  timezone text not null default 'America/Los_Angeles',
  follow_up_required boolean not null default false,
  reconciliation_required boolean not null default false,
  patient_notes text not null default '',
  staff_notes text not null default '',
  cancellation_reason text,
  version integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_at > starts_at),
  check (occupied_until >= ends_at),
  unique (clinic_id, reference_code),
  unique (clinic_id, id),
  foreign key (clinic_id, location_id) references public.locations(clinic_id, id),
  foreign key (clinic_id, patient_id) references public.patients(clinic_id, id),
  foreign key (clinic_id, service_id) references public.services(clinic_id, id),
  foreign key (clinic_id, provider_id) references public.providers(clinic_id, id),
  foreign key (clinic_id, chair_id) references public.resources(clinic_id, id)
);

create index idx_appointments_clinic_start_status
  on public.appointments (clinic_id, starts_at, status);

create index idx_appointments_provider_start
  on public.appointments (clinic_id, provider_id, starts_at);

create index idx_appointments_patient
  on public.appointments (clinic_id, patient_id, starts_at desc);

create table public.booking_holds (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics(id) on delete cascade,
  appointment_id uuid not null,
  status text not null default 'active' check (status in ('active', 'converted', 'released', 'expired')),
  expires_at timestamptz not null,
  assigned_to_user_id uuid references auth.users(id),
  decision_reason text,
  resolved_at timestamptz,
  resolved_by_user_id uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (clinic_id, appointment_id),
  foreign key (clinic_id, appointment_id) references public.appointments(clinic_id, id) on delete cascade
);

create index idx_booking_holds_active_expiry
  on public.booking_holds (clinic_id, expires_at)
  where status = 'active';

create table public.resource_reservations (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics(id) on delete cascade,
  appointment_id uuid,
  exception_id uuid,
  reservation_kind text not null check (reservation_kind in ('appointment', 'hold', 'block')),
  resource_kind text not null check (resource_kind in ('provider', 'chair')),
  resource_id uuid not null,
  occupied_range tstzrange not null,
  released_at timestamptz,
  created_at timestamptz not null default now(),
  check (not isempty(occupied_range)),
  check (appointment_id is not null or exception_id is not null),
  foreign key (clinic_id, appointment_id) references public.appointments(clinic_id, id) on delete cascade,
  foreign key (clinic_id, exception_id) references public.availability_exceptions(clinic_id, id) on delete cascade,
  constraint no_overlapping_active_resource_reservations
    exclude using gist (
      clinic_id with =,
      resource_kind with =,
      resource_id with =,
      occupied_range with &&
    ) where (released_at is null)
);

create index idx_resource_reservations_active_lookup
  on public.resource_reservations (clinic_id, resource_kind, resource_id)
  where released_at is null;

create table public.appointment_events (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics(id) on delete cascade,
  appointment_id uuid not null,
  event_type text not null,
  from_status text,
  to_status text,
  actor_type text not null check (actor_type in ('patient', 'staff', 'system', 'ai_agent')),
  actor_user_id uuid references auth.users(id),
  reason text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  foreign key (clinic_id, appointment_id) references public.appointments(clinic_id, id) on delete cascade
);

create index idx_appointment_events_appt
  on public.appointment_events (clinic_id, appointment_id, created_at);

create table public.appointment_management_tokens (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics(id) on delete cascade,
  appointment_id uuid not null,
  token_hash text not null unique,
  channel text not null check (channel in ('email', 'sms')),
  expires_at timestamptz not null,
  revoked_at timestamptz,
  last_verified_at timestamptz,
  created_at timestamptz not null default now(),
  foreign key (clinic_id, appointment_id) references public.appointments(clinic_id, id) on delete cascade
);

-- ---------------------------------------------------------------------------
-- 6. Waitlist, Support Cases, Conversations
-- ---------------------------------------------------------------------------

create table public.waitlist_entries (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics(id) on delete cascade,
  location_id uuid not null,
  patient_id uuid not null,
  service_id uuid not null,
  preferred_provider_id uuid,
  preferred_days integer[] not null default array[1,2,3,4,5]::integer[],
  preferred_time_window text not null default 'any' check (preferred_time_window in ('morning', 'afternoon', 'any')),
  status text not null default 'active' check (status in ('active', 'offered', 'booked', 'expired', 'cancelled')),
  offer_expires_at timestamptz,
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (clinic_id, location_id) references public.locations(clinic_id, id),
  foreign key (clinic_id, patient_id) references public.patients(clinic_id, id),
  foreign key (clinic_id, service_id) references public.services(clinic_id, id),
  foreign key (clinic_id, preferred_provider_id) references public.providers(clinic_id, id)
);

create table public.support_cases (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics(id) on delete cascade,
  location_id uuid not null,
  patient_id uuid,
  appointment_id uuid,
  case_type text not null check (case_type in ('callback', 'chat_handoff', 'closure_reconcile', 'hold_followup')),
  urgency text not null default 'normal' check (urgency in ('normal', 'urgent')),
  status text not null default 'open' check (status in ('open', 'assigned', 'resolved', 'closed')),
  assigned_to_user_id uuid references auth.users(id),
  contact_name text not null default '',
  contact_email text not null default '',
  contact_phone text not null default '',
  summary text not null,
  resolution_notes text not null default '',
  due_at timestamptz,
  resolved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (clinic_id, location_id) references public.locations(clinic_id, id),
  foreign key (clinic_id, patient_id) references public.patients(clinic_id, id),
  foreign key (clinic_id, appointment_id) references public.appointments(clinic_id, id)
);

create index idx_support_cases_open
  on public.support_cases (clinic_id, status, urgency, created_at);

create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics(id) on delete cascade,
  session_token_hash text not null unique,
  locale text not null default 'en' check (locale in ('en', 'es', 'pt')),
  operating_mode text not null default 'after_hours_ai' check (operating_mode in ('after_hours_ai', 'staff_inbox', 'human_takeover')),
  taken_over_by_user_id uuid references auth.users(id),
  taken_over_at timestamptz,
  status text not null default 'active' check (status in ('active', 'closed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (clinic_id, id)
);

create table public.conversation_messages (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics(id) on delete cascade,
  conversation_id uuid not null,
  sender_role text not null check (sender_role in ('patient', 'assistant', 'staff', 'system')),
  sender_user_id uuid references auth.users(id),
  content text not null,
  sources jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  foreign key (clinic_id, conversation_id) references public.conversations(clinic_id, id) on delete cascade
);

-- ---------------------------------------------------------------------------
-- 7. Knowledge Corpus (pgvector), Notifications, Idempotency & Audit
-- ---------------------------------------------------------------------------

create table public.knowledge_sources (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics(id) on delete cascade,
  source_key text not null,
  locale text not null default 'en' check (locale in ('en', 'es', 'pt')),
  title text not null,
  source_url text not null,
  revision text not null,
  checksum text not null,
  approval_status text not null default 'approved' check (approval_status in ('approved', 'disabled')),
  is_active boolean not null default true,
  published_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (clinic_id, source_key, locale, revision),
  unique (clinic_id, id)
);

create table public.knowledge_chunks (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics(id) on delete cascade,
  source_id uuid not null,
  locale text not null default 'en' check (locale in ('en', 'es', 'pt')),
  heading text not null default '',
  chunk_index integer not null,
  content text not null,
  fts tsvector generated always as (to_tsvector('simple', coalesce(heading, '') || ' ' || content)) stored,
  embedding extensions.vector(384) not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (source_id, chunk_index),
  foreign key (clinic_id, source_id) references public.knowledge_sources(clinic_id, id) on delete cascade
);

create index idx_knowledge_chunks_fts
  on public.knowledge_chunks using gin (fts);

create table public.knowledge_jobs (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics(id) on delete cascade,
  source_key text not null,
  action text not null check (action in ('publish', 'unpublish', 'reconcile')),
  payload jsonb not null default '{}'::jsonb,
  status text not null default 'pending' check (status in ('pending', 'processing', 'completed', 'failed')),
  attempts integer not null default 0,
  last_error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.notification_jobs (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics(id) on delete cascade,
  appointment_id uuid,
  invitation_id uuid references public.staff_invitations(id) on delete cascade,
  template_key text not null,
  recipient_email text not null,
  idempotency_key text not null unique,
  appointment_version integer,
  scheduled_for timestamptz not null default now(),
  status text not null default 'pending' check (status in ('pending', 'processing', 'sent', 'cancelled', 'failed')),
  attempts integer not null default 0,
  provider_message_id text,
  last_error text,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (clinic_id, appointment_id) references public.appointments(clinic_id, id) on delete cascade
);

create index idx_notification_jobs_pending
  on public.notification_jobs (status, scheduled_for)
  where status = 'pending';

create table public.delivery_events (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid references public.clinics(id) on delete cascade,
  notification_job_id uuid references public.notification_jobs(id) on delete set null,
  provider_event_id text not null unique,
  event_type text not null,
  payload jsonb not null default '{}'::jsonb,
  received_at timestamptz not null default now()
);

create table public.idempotency_keys (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics(id) on delete cascade,
  scope text not null,
  idempotency_key text not null,
  request_hash text not null,
  status text not null default 'completed' check (status in ('in_progress', 'completed', 'failed')),
  appointment_id uuid,
  response_payload jsonb not null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '7 days'),
  unique (clinic_id, scope, idempotency_key)
);

create table public.audit_events (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics(id) on delete cascade,
  actor_user_id uuid references auth.users(id),
  actor_role text,
  action text not null,
  entity_type text not null,
  entity_id uuid,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index idx_audit_events_clinic_time
  on public.audit_events (clinic_id, created_at desc);

-- Updated_at trigger helper
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger trg_clinics_updated_at before update on public.clinics for each row execute function public.set_updated_at();
create trigger trg_locations_updated_at before update on public.locations for each row execute function public.set_updated_at();
create trigger trg_staff_memberships_updated_at before update on public.staff_memberships for each row execute function public.set_updated_at();
create trigger trg_staff_invitations_updated_at before update on public.staff_invitations for each row execute function public.set_updated_at();
create trigger trg_providers_updated_at before update on public.providers for each row execute function public.set_updated_at();
create trigger trg_resources_updated_at before update on public.resources for each row execute function public.set_updated_at();
create trigger trg_services_updated_at before update on public.services for each row execute function public.set_updated_at();
create trigger trg_availability_rules_updated_at before update on public.availability_rules for each row execute function public.set_updated_at();
create trigger trg_patients_updated_at before update on public.patients for each row execute function public.set_updated_at();
create trigger trg_patient_contacts_updated_at before update on public.patient_contacts for each row execute function public.set_updated_at();
create trigger trg_appointments_updated_at before update on public.appointments for each row execute function public.set_updated_at();
create trigger trg_booking_holds_updated_at before update on public.booking_holds for each row execute function public.set_updated_at();
create trigger trg_waitlist_entries_updated_at before update on public.waitlist_entries for each row execute function public.set_updated_at();
create trigger trg_support_cases_updated_at before update on public.support_cases for each row execute function public.set_updated_at();
create trigger trg_conversations_updated_at before update on public.conversations for each row execute function public.set_updated_at();
create trigger trg_knowledge_sources_updated_at before update on public.knowledge_sources for each row execute function public.set_updated_at();
create trigger trg_knowledge_jobs_updated_at before update on public.knowledge_jobs for each row execute function public.set_updated_at();
create trigger trg_notification_jobs_updated_at before update on public.notification_jobs for each row execute function public.set_updated_at();
