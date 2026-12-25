-- Synthetic development seed data for Culver City Family Dental Center
-- All patient names, emails, and phone numbers are synthetic (@example.invalid / 555-01xx).

insert into public.clinics (
  id, slug, name, timezone, phone, email, address_line1, city, state, postal_code,
  review_hold_hours, review_cutoff_minutes, booking_horizon_days, slot_step_minutes,
  online_booking_enabled, ai_support_enabled
) values (
  '00000000-0000-4000-8000-000000000001',
  'culver-city',
  'Culver City Family Dental Center',
  'America/Los_Angeles',
  '(310) 642-5999',
  'info@drcrisferrari.com',
  '5859 Uplander Way',
  'Culver City',
  'CA',
  '90230',
  24,
  120,
  60,
  15,
  true,
  true
) on conflict (slug) do nothing;

insert into public.locations (
  id, clinic_id, slug, name, timezone, address_line1, city, state, postal_code, phone, is_active
) values (
  '00000000-0000-4000-8000-000000000010',
  '00000000-0000-4000-8000-000000000001',
  'main-office',
  'Culver City Main Office',
  'America/Los_Angeles',
  '5859 Uplander Way',
  'Culver City',
  'CA',
  '90230',
  '(310) 642-5999',
  true
) on conflict (clinic_id, slug) do nothing;

-- Providers
insert into public.providers (
  id, clinic_id, location_id, slug, display_name, credentials, specialty, languages, is_active
) values
  (
    '00000000-0000-4000-8000-000000000101',
    '00000000-0000-4000-8000-000000000001',
    '00000000-0000-4000-8000-000000000010',
    'dr-ferrari',
    'Dr. Cristiana Ferrari',
    'DDS',
    'Cosmetic & Family Dentistry',
    array['en', 'es', 'pt']::text[],
    true
  ),
  (
    '00000000-0000-4000-8000-000000000102',
    '00000000-0000-4000-8000-000000000001',
    '00000000-0000-4000-8000-000000000010',
    'maya-alvarez-rdh',
    'Maya Alvarez (Synthetic)',
    'RDH',
    'Preventive Hygiene',
    array['en', 'es']::text[],
    true
  )
on conflict (clinic_id, slug) do nothing;

-- Chairs / Operatory Rooms
insert into public.resources (
  id, clinic_id, location_id, code, name, resource_type, is_active
) values
  (
    '00000000-0000-4000-8000-000000000201',
    '00000000-0000-4000-8000-000000000001',
    '00000000-0000-4000-8000-000000000010',
    'CHAIR-1',
    'Operatory Suite 1',
    'chair',
    true
  ),
  (
    '00000000-0000-4000-8000-000000000202',
    '00000000-0000-4000-8000-000000000001',
    '00000000-0000-4000-8000-000000000010',
    'CHAIR-2',
    'Operatory Suite 2',
    'chair',
    true
  ),
  (
    '00000000-0000-4000-8000-000000000203',
    '00000000-0000-4000-8000-000000000001',
    '00000000-0000-4000-8000-000000000010',
    'ROOM-3',
    'Hygiene Room 3',
    'room',
    true
  )
on conflict (clinic_id, code) do nothing;

-- Services
insert into public.services (
  id, clinic_id, service_key, name, category, booking_mode, duration_minutes, buffer_minutes, min_notice_minutes, sanity_service_slug, sort_order
) values
  ('00000000-0000-4000-8000-000000000301', '00000000-0000-4000-8000-000000000001', 'routine-cleaning', 'Routine Cleaning & Exam', 'general', 'auto_confirm', 60, 15, 120, 'general', 1),
  ('00000000-0000-4000-8000-000000000302', '00000000-0000-4000-8000-000000000001', 'general-checkup', 'Comprehensive Exam & Digital X-Rays', 'general', 'auto_confirm', 45, 15, 120, 'general', 2),
  ('00000000-0000-4000-8000-000000000303', '00000000-0000-4000-8000-000000000001', 'emergency-eval', 'Same-Day Emergency Evaluation', 'emergency', 'auto_confirm', 30, 10, 30, 'general', 3),
  ('00000000-0000-4000-8000-000000000304', '00000000-0000-4000-8000-000000000001', 'invisalign-consult', 'Invisalign Clear Aligner Consultation', 'cosmetic', 'staff_review', 45, 15, 1440, 'cosmetic', 4),
  ('00000000-0000-4000-8000-000000000305', '00000000-0000-4000-8000-000000000001', 'veneers-consult', 'Porcelain Veneers & Lumineers Consultation', 'cosmetic', 'staff_review', 60, 15, 1440, 'cosmetic', 5),
  ('00000000-0000-4000-8000-000000000306', '00000000-0000-4000-8000-000000000001', 'teeth-whitening', 'ZOOM In-Office Whitening', 'cosmetic', 'staff_review', 75, 15, 1440, 'cosmetic', 6),
  ('00000000-0000-4000-8000-000000000307', '00000000-0000-4000-8000-000000000001', 'tmj-botox-consult', 'TMJ / Therapeutic BOTOX Consultation', 'tmj', 'staff_review', 45, 15, 1440, 'tmj', 7),
  ('00000000-0000-4000-8000-000000000308', '00000000-0000-4000-8000-000000000001', 'periodontal-consult', 'Periodontal Care Consultation', 'general', 'staff_review', 60, 15, 1440, 'general', 8),
  ('00000000-0000-4000-8000-000000000309', '00000000-0000-4000-8000-000000000001', 'cosmetic-consult', '20-Min Cosmetic Smile Consultation', 'cosmetic', 'staff_review', 20, 10, 1440, 'cosmetic', 9),
  ('00000000-0000-4000-8000-000000000310', '00000000-0000-4000-8000-000000000001', 'dental-implants-consult', 'Dental Implants Consultation', 'general', 'staff_review', 60, 15, 1440, 'general', 10),
  ('00000000-0000-4000-8000-000000000311', '00000000-0000-4000-8000-000000000001', 'crowns-bridges-consult', 'Crowns & Bridges Consultation', 'general', 'staff_review', 45, 15, 1440, 'general', 11)
on conflict (clinic_id, service_key) do nothing;

-- Provider Service Eligibility
insert into public.provider_services (clinic_id, provider_id, service_id)
select '00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000101', s.id
from public.services s
where s.clinic_id = '00000000-0000-4000-8000-000000000001'
on conflict (provider_id, service_id) do nothing;

insert into public.provider_services (clinic_id, provider_id, service_id)
values
  ('00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000102', '00000000-0000-4000-8000-000000000301'),
  ('00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000102', '00000000-0000-4000-8000-000000000302'),
  ('00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000102', '00000000-0000-4000-8000-000000000306')
on conflict (provider_id, service_id) do nothing;

-- Clinic-wide recurring Mon-Fri operating hours (36h/week America/Los_Angeles)
insert into public.availability_rules (
  clinic_id, location_id, provider_id, day_of_week, start_local_time, end_local_time, is_active
)
select
  '00000000-0000-4000-8000-000000000001',
  '00000000-0000-4000-8000-000000000010',
  null,
  v.dow,
  v.start_t::time,
  v.end_t::time,
  true
from (values
  (1, '09:00:00', '18:00:00'),
  (2, '08:00:00', '17:00:00'),
  (3, '08:00:00', '17:00:00'),
  (4, '08:00:00', '17:00:00'),
  (5, '08:00:00', '13:00:00')
) as v(dow, start_t, end_t)
where not exists (
  select 1 from public.availability_rules ar
  where ar.clinic_id = '00000000-0000-4000-8000-000000000001'
    and ar.provider_id is null
    and ar.day_of_week = v.dow
);

-- Synthetic sample patient (no real PHI)
insert into public.patients (
  id, clinic_id, first_name, last_name, preferred_language
) values (
  '00000000-0000-4000-8000-000000000401',
  '00000000-0000-4000-8000-000000000001',
  'Elena',
  'Vance',
  'en'
) on conflict (clinic_id, id) do nothing;

insert into public.patient_contacts (
  clinic_id, patient_id, email_normalized, phone_e164, is_primary
) select
  '00000000-0000-4000-8000-000000000001',
  '00000000-0000-4000-8000-000000000401',
  'elena.vance.synthetic@example.invalid',
  '+13105550101',
  true
where not exists (
  select 1 from public.patient_contacts pc
  where pc.clinic_id = '00000000-0000-4000-8000-000000000001'
    and pc.patient_id = '00000000-0000-4000-8000-000000000401'
);
