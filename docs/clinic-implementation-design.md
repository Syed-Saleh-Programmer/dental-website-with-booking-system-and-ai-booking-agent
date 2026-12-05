# Clinic Implementation Design and Milestones

This design covers one patient launch for the existing Culver City Family Dental Center website, booking portal, and live after-hours support. Supabase owns the appointment calendar. A routine checkup books automatically if a slot is free. A specialized treatment request holds a slot for staff review. The policy defaults and launch conditions below are for review.

See the [clinic plan](clinic-booking-plan.md) for scope and the [progress log](progress.md) for current status.

## Architecture and ownership

| Part | Owns |
| --- | --- |
| One Next.js app | Existing public pages, patient booking and appointment management, staff portal, server endpoints, and chat UI. Separate route groups and layouts keep access boundaries clear. |
| Sanity | Public text, images, services, clinic details, and SEO. Use clinic-approved public content in drafts and published datasets. |
| Supabase | Staff identity and roles, patient booking data, calendar and reservations, review and handoff queues, audit records, and pgvector knowledge search. |
| Resend | Staff invitations and approved transactional appointment messages. Supabase keeps the send queue and delivery history. |
| Vercel AI SDK | Grounded text responses using `openai/gpt-oss-120b` on Groq and OpenRouter where the data is eligible. The booking service handles writes. |

Use one server-side booking service for the public site, portal, and chat. Put clinic scope, validation, pricing or service information, and permission checks in the correct system. Supabase decides whether a service can be booked and which provider, chair, hours, buffers, and lead time apply. Sanity provides the public service description and a stable link to the matching service.

## Public website and patient booking

- Migrate the existing homepage, about, contact, and service copy to typed Sanity documents. Preserve existing URLs and responsive layouts. Add draft preview for authorized editors and a signed publish webhook to refresh affected pages and knowledge sources. Keep the current portrait and static assets. Fix the missing social image and metadata base during this migration. [Sanity for Next.js](https://www.sanity.io/docs/nextjs/introduction) · [Sanity webhooks](https://www.sanity.io/docs/http-reference/webhooks)

- Wire the homepage’s desktop and mobile appointment forms, service links, header button, and contact page to the same booking flow. Replace the contact form’s simulated success. Let an entry point pass a service selection without putting patient details into the URL. Reserve a general contact path for callback requests and show whether the clinic received a request or confirmed an appointment.

- The booking flow shows a service, available times in `America/Los_Angeles`, and a review step. Collect the minimum contact information and verify the chosen channel. Use a secure guest flow and a clinic-approved management link or code for reschedule and cancellation. Keep identity and visit details out of shared caches, analytics, and URLs. Use a short-lived, scoped token if a link is used, and verify authorization again when changing a booking.

- A confirmed routine visit gets a reference after the database commit. A specialized request gets a review receipt and the hold deadline. Show validation errors, a slot conflict, an expired hold, or a network error without losing the patient’s safe form selections. Test the booking flow with keyboard navigation, mobile layouts, screen reader labels, and clear status feedback.

## Calendar, holds, and appointment records

- Store UTC start and end times and a clinic time zone for display, recurring hours, and deadlines. Model services and their duration, buffers, eligible providers, physical chairs or rooms, shifts, closures, and notice periods. Public availability returns bookable slots without exposing the internal calendar or patient records.

- Keep appointment states for pending review, confirmed, arrived, completed, cancelled, declined, and no-show. Track a review hold and its expiry separately. A routine booking reserves the needed resources immediately after validation. A specialized request creates the pending record and resource hold together. Staff approval converts a valid hold into a booking. Rejection, cancellation, or expiry releases the resources.

- **Proposed hold policy.** Let the clinic set a review deadline and a cutoff before the visit. Show the earlier deadline to the patient and staff. At expiry, release the slot, flag the request for follow-up, and require a fresh reservation before confirmation. If the original time has been taken, offer a new time to the patient. The clinic chooses the exact duration and response expectation before launch.

- Confirm, approve, reschedule, or cancel in one database transaction. Recheck the current schedule after acquiring the shared schedule lock. Use a Postgres exclusion constraint on each active resource and occupied time range to prevent double-booking. Keep both provider and chair allocations in the same transaction. A reschedule that encounters a conflict keeps the original appointment. A new closure blocks online booking and creates work for staff to reconcile affected confirmed visits. [PostgreSQL range constraints](https://www.postgresql.org/docs/17/rangetypes.html#RANGETYPES-CONSTRAINT) · [PostgreSQL locking](https://www.postgresql.org/docs/17/explicit-locking.html) · [Supabase extensions](https://supabase.com/docs/guides/database/extensions)

- Use the database clock after locking to test hold expiration. Remove expired allocations in a transaction and run scheduled cleanup for unattended holds. Store a unique operation key and the confirmed result so a retry yields the same outcome even after a hold expires. Reject reuse of a key for a different request. Write the appointment, change history, and message queue entry together. [PostgreSQL clock functions](https://www.postgresql.org/docs/17/functions-datetime.html) · [Supabase Cron](https://supabase.com/docs/guides/cron)

Proposed data groups include clinics and locations, users and role memberships, pending staff invitations, services and providers, resources and schedules, patient contact records, appointments and holds, history and audit events, support cases, message jobs, and published knowledge sources and chunks. Link related rows by clinic scope. Preserve booking events, source, actor, and state for each appointment.

### Service contracts

| Caller | Main operations |
| --- | --- |
| Public site | List bookable services and slots. Verify contact. Submit a routine booking or a specialized request. View, reschedule, or cancel an appointment through a scoped management session. |
| Staff portal | Search and filter, get appointment history, add a phone booking, approve or reject a pending request, change an appointment, and edit availability. Admin-only operations manage staff invitations and membership. |
| Support agent | Search public clinic knowledge, list services, find slots, and return a booking proposal. The secure booking surface verifies contact and completes the operation. |
| System jobs | Process verified Sanity and Resend webhooks, refresh published knowledge, expire holds, and send queued notifications. |

Use structured outcomes for confirmed bookings, requests pending review, slot conflicts, expired holds, and authorization failures. Keep the appointment or request reference stable across retries.

## Admin portal and staff invitations

| Screen | What staff can do |
| --- | --- |
| Dashboard and calendar | See today’s schedule, expiring holds, new requests, and follow-ups. Use day and week views by provider or resource. Open the booking detail from the calendar. |
| Appointment list and detail | Search by booking reference, name, phone, or email. Filter by date, status, provider, service, and source. View visit and contact details, review status, consented preferences, message outcomes, and history. Create phone bookings, change or cancel visits, mark arrival, completion, or no-show. |
| Specialized review queue | See the review deadline, assign an owner, approve or reject with a reason, and follow up on expired holds or changed dates. The patient sees the result after it is saved. |
| Patients, waitlist, and inbox | Find appointment history and contact preferences. Review duplicate profiles before merging. Manage waitlist offers and callback requests. Take over a chat handoff, assign it, and record the resolution. |
| Settings and reports | Manage service rules, clinic and provider hours, holidays, closures, and automation hours. Give authorized roles aggregate reports and restrict patient exports to specifically approved roles with an audit trail. |

| Role | Permissions |
| --- | --- |
| Admin | Only this role can invite staff and managers, resend or revoke invitations, and assign or revoke membership. Admins also manage access history. |
| Manager | Proposed scope covers schedules, services, closures, queues, and reporting. Managers can manage bookings within clinic policy. |
| Staff | Proposed scope covers their assigned bookings and support cases. Authorized staff can review specialized requests and access the patient details needed for their work. |

An admin invites a specific email address and chooses staff or manager. The invite is one-use, expires, and is bound to a clinic and role. Acceptance requires the matching verified account. Check active admin membership and MFA at each invitation action, including resend and revoke. Assign the role on the server and check active membership on protected operations. Protect against removing the only active admin. Configure Supabase Auth custom SMTP through Resend or use supported generated links with the approved sender. [Supabase custom SMTP](https://supabase.com/docs/guides/auth/auth-smtp) · [Supabase MFA](https://supabase.com/docs/guides/auth/auth-mfa) · [Supabase RLS](https://supabase.com/docs/guides/database/postgres/row-level-security)

## After-hours support

- Use approved Sanity FAQs, hours, policies, and service pages as source material. A signed webhook queues publishing or removal events. Version, chunk, and embed approved text with a separate embedding model. Use a multilingual model if the clinic launches Spanish and Portuguese support. Search active Supabase pgvector chunks by clinic and language, with keyword matching for exact names. Attach sources to answers and route missing or conflicting information to staff. [Supabase hybrid search](https://supabase.com/docs/guides/ai/hybrid-search)

- The assistant handles clinic information, availability, and guidance through the secure booking form. It can show live slot proposals, then the patient verifies and confirms through the same first-party booking service as the website. During staffed hours or on request, route to the staff inbox. Use clinic-approved fixed wording for urgent or clinical messages. Staff can take over a chat or pause automation.

- **Provider routing.** Use Groq directly as primary and OpenRouter as fallback with `openai/gpt-oss-120b` on both. Try OpenRouter once on an eligible rate limit or transient failure before output starts. Respect cooldown, latency, and spending caps. Restrict OpenRouter routing to approved endpoints and upstreams with capacity independent of the primary. Keep appointment writes out of provider retries. [Groq rate limits](https://console.groq.com/docs/rate-limits) · [OpenRouter routing](https://openrouter.ai/docs/guides/routing/provider-selection)

- **Patient-data routing.** The clinic reports signed coverage for its OpenRouter production route. Before live traffic, the privacy owner matches each signed agreement to the exact account, model endpoint, features, allowed upstreams, retention, and logging. OpenRouter publicly says it does not offer a HIPAA BAA under its published offering, and Groq’s published BAA excludes free services. Rely on the verified production agreement and approved routes. The app sends a patient conversation to the fallback only when the request is eligible under that route’s coverage. If no covered route is available, show the secure booking flow or staff handoff. [OpenRouter BAA policy](https://openrouter.ai/blog/insights/governing-team-ai-spend/) · [Groq BAA](https://console.groq.com/docs/legal/customer-business-associate-addendum) · [HHS cloud and BAA guidance](https://www.hhs.gov/hipaa/for-professionals/special-topics/health-information-technology/cloud-computing/index.html)

## Delivery and clinic safeguards

- Queue messages after booking or invite state is saved. Send appointment confirmations, hold receipts and outcomes, changes, reminders, and approved verification messages. Verify the sender domain, sign and deduplicate webhook events, use stable email idempotency keys, and surface bounces or failed jobs to staff. Use minimal message content and secure links for details. Approve treatment-related email data and vendor coverage before enabling it. [Resend idempotency keys](https://resend.com/docs/dashboard/emails/idempotency-keys) · [Resend webhook signatures](https://resend.com/docs/webhooks/verify-webhooks-requests) · [Resend Enterprise terms](https://resend.com/legal/enterprise-terms)

- Review applicable HIPAA and California medical privacy requirements with the clinic. Inventory patient data flows across hosting, database, backups, email, chat, support and monitoring. Obtain required vendor agreements and document risk analysis before live data. Verify Supabase plan and configuration for any protected data. Keep dev and preview synthetic, enforce least privilege and row-level security, protect patient pages from shared caching, and keep tracking scripts and sensitive logs off private flows. [HHS Security Rule](https://www.hhs.gov/hipaa/for-professionals/security/laws-regulations/index.html) · [HHS cloud and BAA guidance](https://www.hhs.gov/hipaa/for-professionals/special-topics/health-information-technology/cloud-computing/index.html) · [Supabase HIPAA setup](https://supabase.com/docs/guides/security/hipaa-compliance) · [California Attorney General guidance](https://oag.ca.gov/system/files/media/healthcare-guidance.pdf)

- Define record retention, access and correction handling, role review, incident response, backup and restore, and staff training before rollout. Use aggregate logs and metrics for booking conflicts, review backlog, hold expiry, provider errors, and delivery outcomes. Give staff separate switches for online booking and AI support and train them on the manual booking and outage process.

## Implementation milestones

| Milestone | Evidence it works |
| --- | --- |
| 1. Confirm clinic policies and create the foundation | Service rules and test scenarios are documented. Local Supabase has migrations, synthetic records, role policies, and a booking transaction tested against availability and resource conflicts. |
| 2. Wire the site and CMS | Staff can publish a Sanity edit without a code deploy. Desktop and mobile forms create verified bookings or requests. A routine visit confirms only after a save, and a specialized request blocks its selected time. |
| 3. Deliver the portal and notifications | An admin can invite and revoke a staff or manager account. Staff can find a booking, change it, and resolve a specialized request. The patient sees the correct status and receives an approved message. |
| 4. Pilot RAG and after-hours support | Synthetic chats answer from current sources, handle Groq rate limits on eligible traffic, preserve the booking flow on model outage, and stop when staff take over. Evaluate English, Spanish, and Portuguese if enabled. |
| 5. Approve live rollout | Clinic owners approve role permissions, review deadlines, vendor coverage and retention. Reconcile scheduled visits, test restore, verify security and accessibility, and pilot with the front desk before widening availability. |

Test simultaneous booking attempts, expiry while awaiting a database lock, duplicate confirmation after a lost response, conflicting reschedule, and closures that affect existing visits. Verify that managers and staff cannot invite, resend, revoke, or assign roles even when they call the server directly. Test expired links, a forwarded link opened by the wrong account, and immediate denial of portal access when an active membership is revoked. Simulate Groq rate limits, approve a fallback on the configured route, and prove that an unapproved upstream cannot receive a patient request. Exercise both providers failing, review outcomes, stale reminders, and signed webhook retries.
