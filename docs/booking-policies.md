# Clinic Booking Policies and Acceptance Scenarios

Last updated: December 8, 2026  
Status: Verified clinic hours & service catalog aligned with Dr. Ferrari Client Knowledge Brief

This document defines the service catalog, scheduling rules, hold deadlines, role permissions, and verification scenarios for Culver City Family Dental Center (`culver-city`). All deadlines, buffers, notice windows, and service modes are stored in Supabase so clinic admins and managers can adjust them without a code deploy.

---

## 1. Clinic & Location Defaults

| Setting | Default Value | Notes |
| --- | --- | --- |
| Clinic slug | `culver-city` | Single clinic at launch; all operational tables scoped by `clinic_id` |
| Practice name | Culver City Family Dental Center | Dr. Cristiana Ferrari, DDS (Cosmetic & Family Dentistry) |
| Location | 5859 Uplander Way, Culver City, CA 90230 | |
| Time zone | `America/Los_Angeles` | Recurring rules evaluated in local time; instants stored in UTC |
| Standard public hours | Mon `09:00`–`18:00`, Tue–Thu `08:00`–`17:00`, Fri `08:00`–`13:00`, Sat–Sun Closed | 36 clinical hours/week; holiday blocks managed via `availability_exceptions` & Google Calendar sync |
| Booking horizon | `60` days | Maximum days ahead patients can see online slots |
| Slot step interval | `15` minutes | Candidate start times aligned to 15-minute increments |
| Online booking flag | `true` | Staff emergency switch (`online_booking_enabled`) |
| AI support flag | `true` | Staff emergency switch (`ai_support_enabled`) |

---

## 2. Service Catalog & Booking Modes

Each service defines whether online requests confirm immediately (`auto_confirm`) or place a temporary resource hold for staff review (`staff_review`), plus duration, post-visit buffer, minimum notice, and required resource types (provider + physical chair/room).

| Service Key | Display Name | Mode | Duration | Buffer | Min Notice | Required Resources |
| --- | --- | --- | --- | --- | --- | --- |
| `routine-cleaning` | Routine Cleaning & Exam | `auto_confirm` | 60 min | 15 min | 120 min (2h) | 1 eligible provider + 1 chair |
| `general-checkup` | Comprehensive Exam & Digital X-Rays | `auto_confirm` | 45 min | 15 min | 120 min (2h) | 1 eligible provider + 1 chair |
| `emergency-eval` | Same-Day Emergency Evaluation | `auto_confirm` | 30 min | 10 min | 30 min | 1 eligible provider + 1 chair |
| `cosmetic-consult` | 20-Min Cosmetic Smile Consultation | `staff_review` | 20 min | 10 min | 1440 min (24h) | 1 eligible provider + 1 chair |
| `invisalign-consult` | Invisalign Clear Aligner Consultation | `staff_review` | 45 min | 15 min | 1440 min (24h) | 1 eligible provider + 1 chair |
| `veneers-consult` | Porcelain Veneers & Lumineers Consultation | `staff_review` | 60 min | 15 min | 1440 min (24h) | 1 eligible provider + 1 chair |
| `teeth-whitening` | ZOOM In-Office Whitening | `staff_review` | 75 min | 15 min | 1440 min (24h) | 1 eligible provider + 1 chair |
| `dental-implants-consult` | Dental Implants Consultation | `staff_review` | 60 min | 15 min | 1440 min (24h) | 1 eligible provider + 1 chair |
| `crowns-bridges-consult` | Crowns & Bridges Consultation | `staff_review` | 45 min | 15 min | 1440 min (24h) | 1 eligible provider + 1 chair |
| `tmj-botox-consult` | TMJ / Therapeutic BOTOX Consultation | `staff_review` | 45 min | 15 min | 1440 min (24h) | 1 eligible provider + 1 chair |
| `periodontal-consult` | Periodontal Care Consultation | `staff_review` | 60 min | 15 min | 1440 min (24h) | 1 eligible provider + 1 chair |

> **Resource rule:** An appointment occupies `[starts_at, ends_at + buffer_minutes)` across **both** the assigned provider and the assigned chair/operatory room.

---

## 3. Specialized Treatment Hold & Expiry Policy

For `staff_review` services:

1. **Hold creation:** Submitting the booking form validates the slot inside a transaction, creates an appointment in `requested` state, creates an active `booking_holds` record, and allocates `[starts_at, ends_at_with_buffer)` in `resource_reservations` for both provider and chair.
2. **Configurable deadline formula:**
   - Clinic default `review_hold_hours`: `24` hours from request creation (adjustable per clinic/service).
   - Clinic default `review_cutoff_minutes_before_visit`: `120` minutes (2 hours) before `starts_at`.
   - Effective deadline:
     `hold_expires_at = LEAST(created_at + review_hold_hours, starts_at - review_cutoff_minutes_before_visit)`
   - If `hold_expires_at <= now()`, the slot cannot be requested online; the patient is offered earlier times or a callback request.
3. **Patient expectation:** Patients see **Request received** along with the exact local `hold_expires_at` deadline and clinic turnaround expectation (e.g., *"Within 1 business day, and before your hold deadline"*).
4. **Staff approval:** Before confirming, the database transaction acquires the clinic schedule lock, checks `hold_expires_at > now()` using the database clock, verifies the appointment is still `requested`, transitions the appointment to `confirmed`, marks the hold `converted`, and preserves the resource reservation.
5. **Rejection or expiry:**
   - **Staff decline:** Appointment transitions to `declined`, hold becomes `released`, and `resource_reservations` are released immediately (`released_at = now()`).
   - **Expiry:** Either lazily inside the next overlapping booking/approval transaction or via scheduled cleanup (`expire_stale_booking_holds`), `booking_holds.status` becomes `'expired'`, `resource_reservations` are released, and `appointments.follow_up_required` is set to `true` with an `appointment_events` entry (`hold_expired`).
   - **Post-expiry rule:** An expired hold can **never** be confirmed in-place. Staff must either offer/book a fresh available slot (which acquires a new reservation) or follow up with the patient.

---

## 4. Appointment Lifecycle States & Transitions

Allowed `appointments.status` values:
- `requested` (initial state for `staff_review` requests)
- `confirmed` (initial state for `auto_confirm` bookings, or approved `requested` bookings)
- `arrived` (patient checked in at front desk)
- `completed` (visit finished)
- `cancelled` (cancelled by patient or staff)
- `declined` (specialized request declined by staff)
- `no_show` (patient did not arrive)

Allowed transitions:
- `requested` → `confirmed` | `declined` | `cancelled`
- `confirmed` → `arrived` | `cancelled` | `no_show` | `confirmed` (on reschedule)
- `arrived` → `completed` | `no_show`
- Terminal states: `completed`, `cancelled`, `declined`, `no_show`

Reschedules keep the original `appointments.id` and `reference_code`, update `starts_at` / `ends_at` / `provider_id` / `chair_id` / `version`, swap resource reservations atomically in one transaction, and append a `rescheduled` row to `appointment_events`.

---

## 5. Role & Access Control Matrix

Staff access requires an active row in `staff_memberships` for the target `clinic_id` (`status = 'active'`). Revoking membership immediately denies portal and API access.

| Capability | `admin` | `manager` | `staff` |
| --- | --- | --- | --- |
| View schedule, appointments, patients, inbox | Yes | Yes | Yes (clinic scope) |
| Create phone/walk-in bookings, reschedule, cancel, mark status | Yes | Yes | Yes |
| Approve or decline specialized treatment requests | Yes | Yes | Yes (when permitted) |
| Edit services, hours, holidays, closures, resources | Yes | Yes | No |
| View aggregate reports & reconciliations | Yes | Yes | Limited |
| Export identifiable patient data (audited) | Yes | Approved only | No |
| Invite `staff` or `manager`, resend/revoke invites | **Yes (MFA required)** | **No** | **No** |
| Assign or revoke staff roles / memberships | **Yes (MFA required)** | **No** | **No** |
| View audit & access history | Yes | No | No |

Additional safeguards:
- Invitation tokens are single-use, email-bound, clinic-bound, role-bound (`manager` or `staff`), and expire (default 72 hours).
- Accepting an invitation requires an authenticated account whose verified email matches the invited email.
- Database triggers/checks prevent demoting or revoking the last active `admin` in a clinic.
- Privileged invitation/membership actions enforce `aal2` (MFA) when MFA enforcement is enabled on the session.

---

## 6. Milestone 1 Test Scenarios (Acceptance Checklist)

Every scenario below must be backed by automated domain tests and/or database transaction tests:

1. **Routine auto-confirm happy path:** Selecting an open slot for `routine-cleaning` creates a `confirmed` appointment, reserves both provider and chair for `[starts_at, ends_at + buffer)`, writes `appointment_events` (`created`), and queues a notification job.
2. **Specialized hold creation:** Selecting an open slot for `invisalign-consult` creates a `requested` appointment, an active `booking_holds` row with `hold_expires_at = LEAST(created_at + 24h, starts_at - 2h)`, and active provider + chair reservations blocking that range from other patients.
3. **Simultaneous booking race (`SLOT_CONFLICT`):** Two concurrent transactions attempting to book overlapping times for the same provider OR same chair result in exactly 1 success and 1 `SLOT_CONFLICT` error (enforced by transaction lock + Postgres `EXCLUDE USING gist`).
4. **Hold expiry while awaiting lock (`HOLD_EXPIRED`):** A specialized request whose `hold_expires_at <= clock_timestamp()` cannot be approved/confirmed; the transaction marks the hold `expired`, sets `follow_up_required = true`, releases the resource reservation, and returns `HOLD_EXPIRED`.
5. **Idempotent confirmation / retry:** Repeating a create/confirm/approve request with the same `idempotency_key` and identical request hash returns the stored original outcome without creating a second booking, even if the underlying hold has since expired. Reusing an `idempotency_key` with a different payload hash fails with `IDEMPOTENCY_CONFLICT`.
6. **Conflicting reschedule rollback:** Attempting to reschedule an existing `confirmed` visit into an occupied slot returns `SLOT_CONFLICT` and leaves the original appointment and its original resource reservations completely intact.
7. **Closure & reconciliation:** Adding a clinic/provider closure (`availability_exceptions` with `kind = 'closure'`) immediately blocks online slots in that range and flags any overlapping `confirmed` / `requested` visits for staff reconciliation.
8. **Role & invitation enforcement:** `manager` and `staff` callers are rejected (both in server commands and Postgres RLS/RPCs) when attempting to create, resend, or revoke invitations or change roles. Expired or wrong-email invitation acceptance fails. Revoked membership immediately blocks access. Cannot remove the sole active `admin`.
9. **DST transition handling:** Slot generation in `America/Los_Angeles` across spring-forward (23-hour day) and fall-back (25-hour day) dates maps local clinic hours (`08:00`–`17:00`) to exact UTC instants without off-by-one-hour drift.
