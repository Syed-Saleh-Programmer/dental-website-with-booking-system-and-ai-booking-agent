# Clinic Website, Booking Portal, and Support Agent

Patients of Culver City Family Dental Center can book through the existing public website. Clinic staff can manage the full appointment workflow in one portal, and an after-hours support agent can answer clinic questions and help patients book.

## In scope

- **Public website.** Keep the existing Next.js site and manage public pages, services, clinic details, and FAQs in Sanity. Wire the desktop and mobile homepage forms, the contact form, and booking links to the real appointment flow.

- **Booking.** The new Supabase booking portal owns the live appointment calendar. Routine checkups confirm automatically when the selected slot is still available. Specialized treatment requests temporarily reserve the chosen time and go to staff for approval or rejection. Website, staff, and chat share these rules. Collect the minimum patient details through a secure form and support verified rescheduling and cancellation. Reconcile any existing future visits and blocked time before opening live booking.

- **Booking admin portal.** Use Supabase for authentication and appointment data. Provide a searchable appointment list, filters, a calendar, individual booking details and history, and controls to create, reschedule, cancel, and update appointments. Give authorized staff a queue to review, approve, or reject specialized treatment requests. Staff can manage availability and support handoffs according to their role.

- **Staff invitations.** Only admins can invite staff or managers, resend or revoke invitations, and assign access. Managers and staff manage bookings within their permissions. Record significant access and booking changes.

- **Email.** Use Resend for staff invitations and approved appointment verification, confirmations, changes, and reminders. Verify the production plan and contractual coverage before sending messages that contain protected health information. [Resend Enterprise terms](https://resend.com/legal/enterprise-terms)

- **After-hours support.** Launch live support with the public site and booking portal. Use the Vercel AI SDK with `openai/gpt-oss-120b`, Groq as primary, and OpenRouter as fallback for requests it is permitted to process. Ground answers in approved clinic content using Supabase pgvector. Keep patient verification and booking confirmation in the secure first-party flow. [Groq model](https://console.groq.com/docs/model/openai/gpt-oss-120b) · [OpenRouter model](https://openrouter.ai/openai/gpt-oss-120b)

- **Clinic safeguards.** Apply role-based access, staff MFA, audit history, minimal collection and retention, and a restore plan. Use synthetic records for development. Have the clinic review applicable HIPAA and California medical privacy obligations and vendor agreements before handling live patient data. [HHS cloud guidance](https://www.hhs.gov/hipaa/for-professionals/special-topics/health-information-technology/cloud-computing/index.html) · [California Attorney General guidance](https://oag.ca.gov/system/files/media/healthcare-guidance.pdf)

- **Provider routing.** The clinic reports signed coverage for its OpenRouter production route. Use Groq as primary and OpenRouter as fallback with the same model for requests covered on both paths. Before rollout, the clinic’s privacy owner checks the signed terms against the production accounts, model endpoints, and upstream providers. When a covered model cannot respond, keep secure booking and staff handoff available.

## How a request becomes a booking

For a routine checkup, the patient selects a time and completes the secure booking form. Supabase rechecks the slot and reserves the needed resources together. The patient gets a confirmation after the save completes. If the slot has been taken, the patient can choose a new time.

For a specialized treatment, the portal creates a pending request and holds the chosen time. The patient sees **Request received** and the hold deadline. Staff approval confirms a valid hold. Rejection or expiry releases it. The proposal is to flag an expired request for follow-up and require a fresh reservation before confirmation.

See the [implementation design and milestones](clinic-implementation-design.md) for delivery details and acceptance checks.

## Launch settings to confirm

- Set the specialized treatment hold duration, booking cutoff, and turnaround time patients see. Use clinic-configurable deadlines so front-desk hours and holidays are reflected.

- Confirm role permissions and access scope with the front desk. The proposed split gives managers schedules, service settings, reporting, and queues. Staff work bookings and support requests within their assigned scope. Invitations are admin-only.

- Before routing live patient messages, check the reported signed OpenRouter coverage and the Groq agreement against the exact production accounts, endpoints, features, and approved upstreams. Confirm the corresponding hosting, database, email, and monitoring coverage.
