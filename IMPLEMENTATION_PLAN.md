# Clinic website, appointment booking, and AI support

This initial draft is retained for reference. The current decisions and implementation milestones are in the [clinic plan](docs/clinic-booking-plan.md) and [implementation design](docs/clinic-implementation-design.md).

Prepared December 5, 2026 for Culver City Family Dental Center. The first release serves one clinic and one location. The architecture leaves room for additional locations and clinics once the first rollout is proven.

## 1. Architecture

Keep the existing Next.js App Router app. Give the public site, patient booking, and staff portal their own route groups and layouts. Keep scheduling, notifications, and AI integrations in server-only modules. This lets the existing website, the portal, and chat share one booking service, authentication boundary, and deployment. Use a separate deployment when the clinic needs independent release schedules, vendor boundaries, or isolated hosting for patient-facing operations.

```text
src/app/(public)/           Existing public URLs and layout
src/app/(booking)/          /book and /booking/manage
src/app/(staff)/            /staff/appointments, /staff/patients, /staff/inbox, /staff/settings
src/app/api/                Availability, booking, chat, and signed webhook handlers
src/lib/server/booking/     Scheduling rules and transactional commands
src/lib/server/ai/          Retrieval, provider adapter, chat policy, and tool definitions
src/lib/server/content/     CMS reads and publishing events
src/lib/server/email/       Notification templates and delivery adapter
studio/                    Sanity schemas and Studio configuration
supabase/                  Database migrations and synthetic seed data
```

| Boundary | System of record | Responsibility |
| --- | --- | --- |
| Public website | Sanity | Approved public copy, images, FAQs, and SEO metadata |
| Appointment operations | Supabase Postgres or the existing practice system via an integration | Service rules, schedules, appointments, patient contact details, and history |
| Staff access | Supabase Auth and clinic membership in Postgres | Invites, sessions, MFA, roles, and permissions |
| AI knowledge | Supabase Postgres with pgvector | Searchable projection of approved clinic content and its source versions |
| Email | Postgres notification outbox and Resend | Transactional delivery attempts, scheduling, and status |

Use one authoritative appointment calendar. Confirm whether the practice already uses a dental practice management system. If it remains the scheduler, use its supported integration for live availability and writes, with explicit handling for delays, conflicts, and outages. If that integration cannot safely confirm slots, accept requests for staff review. If Supabase becomes the scheduler, reconcile and migrate future appointments and blocks, then move front-desk booking onto it at cutover.

## 2. Public site and CMS

**Choose Sanity Free for the public content.** It provides a hosted editor, two public datasets, up to 20 seats, and two roles. Free roles are Administrator and Viewer. Start with a single trusted publisher. Upgrade to Growth if the clinic needs private datasets or separate editor permissions. Payload is an MIT-licensed option with a Postgres adapter if the project needs self-hosting and more control. Budget for its database, storage, maintenance, and its currently higher Next.js and Node.js requirements. [Sanity pricing](https://www.sanity.io/pricing) · [Sanity with Next.js](https://www.sanity.io/docs/nextjs/introduction) · [Payload hosting](https://payloadcms.com/get-started) · [Payload compatibility](https://payloadcms.com/docs/getting-started/installation) · [Payload Postgres](https://payloadcms.com/docs/database/postgres)

- Keep the existing home, about, contact, and service URLs and the current visual design. Seed the CMS from the current route and component copy. Keep the hero image and layout. Verify booking CTAs, mobile navigation, gallery assets and permissions, and all contact information before publishing. Set the canonical metadata base and supply or replace the currently missing social sharing image.
- Model practice settings, location and public hours, hero and home sections, service pages, team and credentials, FAQ, insurance information, gallery, approved testimonials, and SEO fields. Add useful editor validation for slugs, headings, alt text, and contact links. Put clinic-approved English content first and publish approved Spanish and Portuguese translations as available. Offer a clear language fallback.
- Serve cached public pages from published records. Protect preview and keep draft credentials server-side. Use a verified publish webhook to invalidate content and queue knowledge updates. Support unpublish, bulk reconcile, and rollback. Test that an editor can change and publish a service page without a code deploy. [Sanity webhooks](https://www.sanity.io/docs/http-reference/webhooks)
- Link public service content to a stable bookable service ID when applicable. The booking system controls actual duration, lead time, provider eligibility, closures, and availability. Display changes in public hours alongside a separate check that booking schedules reflect those changes. Use only approved public assets and text in the CMS, including in drafts.
- Replace the homepage form and simulated contact submission when the booking flow is ready. Give booking CTAs a single `/book` destination, with an optional service preselection. Route general contact to the phone or a real, secure callback request. Show confirmation only after the corresponding operation succeeds.

## 3. Appointment and patient operations

### Patient booking

1. Choose location and an eligible appointment type, with an optional provider preference. Show real availability in the clinic's time zone, `America/Los_Angeles` for Culver City.
2. Select a slot and collect the minimum contact information in a secure form. Start with guest booking and verification of the chosen contact channel. Offer a short-lived, scoped appointment management link or code. Keep patient identifiers and visit information out of URLs.
3. Show a review of the service, clinic-local time, and relevant policy. A confirmed slot gets a confirmation reference after the database commits. A callback or manual review request shows when staff will respond and whether a slot is reserved.
4. Allow verified patients to view, reschedule, or cancel their own visits within clinic policy. Refresh availability when a slot disappears. Offer a waitlist or callback when no suitable slot is available. Staff handle exceptions.

### Staff portal

| Screen | Required capabilities |
| --- | --- |
| Appointment list | Server-side search by reference, patient name, email, or phone. Filter by date, status, provider, location, service, and source. Paginate and sort. Offer saved views for today's visits and outstanding requests. |
| Calendar | Day and week views by provider or room. Show shifts, closures, appointments, and blocks. Check conflicts when staff add appointments or change availability. |
| Appointment detail | Reference, status, source, patient and contact details, service, provider, location, resources, local time, communication preferences, and permitted operational notes. Show changes, staff ownership, and notification history. |
| Actions | Create for phone or walk-in bookings, assign or change provider, approve or decline requests, reschedule, cancel with reason, mark arrived, complete, and mark no-show. Capture actor, timestamp, and reason for overrides. |
| Patient directory | Searchable profiles with appointment history and contact preferences. Show possible duplicates and support permissioned, audited merges after staff review. Support guardians or shared contacts by modeling the relationship explicitly. |
| Inbox and waitlist | Assign, prioritize, and resolve callback and chat handoff tasks. Show who owns each item and when it is due. Offer freed slots under a clear expiry and confirm via the normal booking service. |
| Clinic settings | Manage services, eligibility, staff roles, availability, holidays, resource capacity, reminder templates, and automation windows. |
| Reporting | Show bookings and no-shows by source, service, provider, and date, plus inbox backlog. Restrict identifiable exports to explicitly authorized staff and audit downloads. |

Support clinic owner or manager, scheduler or front desk, and provider roles. Providers should see their assigned schedule and the patient details required for their role. Managers own configuration and invite or revoke staff access. Use staff MFA and test the permissions for reads and writes at both the app and database layers. Clinical charting, imaging, prescriptions, billing, and insurance claims are separate initiatives that require practice-system discovery.

### Scheduling rules and concurrency

- Store UTC instants, location time zones as IANA identifiers, and recurring hours as local rules. Enforce duration, buffers, provider eligibility, room or chair capacity, minimum notice, booking horizon, exceptions, and holiday closures. Generate slots on demand for bounded date windows and test daylight-saving changeovers.
- Use `requested`, `confirmed`, `arrived`, `completed`, `cancelled`, `declined`, and `no_show` appointment states with explicit transitions. Record reschedules as events on the original booking. Use a separate expiring hold when a workflow reserves a slot pending verification. Expire holds transactionally before allocating the affected resources and clean them up on a schedule.
- Recheck availability in the write transaction. Reserve all required resources atomically, with an exclusion constraint against overlapping half-open Postgres ranges for each provider, chair, or capacity unit. Represent staff blocks in the same conflict boundary. Lock schedule changes and reservations consistently and surface conflicts as a refreshable booking error. For reschedules, reserve the replacement and release the previous allocation in one transaction. [PostgreSQL range constraints](https://www.postgresql.org/docs/current/rangetypes.html)
- Use scoped idempotency keys and a request fingerprint for retried creates and mutations. Protect concurrent edits with an appointment version. Atomically save the appointment, resource allocations, audit event, and notification job. A repeated request returns the original outcome. An email delivery failure leaves the confirmed booking visible and creates an actionable delivery error.

### Data and server contracts

| Area | Initial tables or responsibilities |
| --- | --- |
| Clinic and access | `clinics`, `locations`, `staff_memberships`, `providers`, `services`, `provider_services`, `resources` |
| Scheduling | `availability_rules`, `availability_exceptions`, `resource_reservations`, `booking_holds`, `appointments`, `appointment_events` |
| Patient and work queue | `patients`, `patient_contacts`, `contact_preferences`, `waitlist_entries`, `support_cases`, `conversations`, `conversation_messages` where retention is approved |
| Knowledge and delivery | `knowledge_sources`, `knowledge_chunks`, `knowledge_jobs`, `notification_jobs`, `delivery_events`, `idempotency_keys`, `audit_events` |

Scope operational rows by `clinic_id` and use clinic-scoped references so related records cannot cross clinics. Resolve clinic membership on the server and enforce row-level security on exposed tables. Use explicit API grants and keep privileged jobs, audit data, and the patient-facing booking commands behind server-only interfaces. Use a scoped database identity for server operations. Store secrets server-side and check authorization for every staff action and patient link. Index membership and foreign keys plus common queries such as clinic and appointment start, status, provider, and normalized contact lookups. Check query plans before adding broader search indexes. [Supabase RLS](https://supabase.com/docs/guides/database/postgres/row-level-security) · [Supabase Next.js Auth](https://supabase.com/docs/guides/auth/server-side/nextjs) · [Supabase Data API grants](https://supabase.com/changelog/45329-breaking-change-tables-not-exposed-to-data-and-graphql-api-automatically)

Implement typed contracts for service discovery, availability, hold, confirm, reschedule, cancel, staff schedule management, and support case creation. Public availability returns bookable slot data without exposing a staff calendar or patient information. Use structured error codes for unavailable slots, expired links, invalid transitions, and verification failures. Route the website, portal, and agent through these same commands.

## 4. AI after-hours booking and RAG

### Operating model

- Start with website chat. During staffed hours route requests to the staff inbox with a clinic-defined response expectation. During configured after-hours windows or when staff are unavailable, the assistant can answer approved administrative questions and guide booking. Derive the mode from clinic time, closures, staffing overrides, and conversation ownership. Staff can pause automation across the clinic or take over an individual conversation. Persist the handoff state so the assistant stops replying after takeover.
- For a new appointment, the assistant can look up eligible services and available slots. Use a secure first-party booking panel inside or alongside chat for identity verification and final patient confirmation. Book eligible appointment types automatically after the patient confirms, using the shared booking command. Only show a confirmation reference from the successful transaction. Route uncertain requests or services requiring staff approval to the inbox. Send appointment changes through the authenticated or verified management flow.
- Answer administrative questions about public hours, directions, approved services, insurance policy, and appointment preparation. Give source links and hand off when the sources are missing, stale, or ambiguous. Use a clinic-approved fixed response for emergency or clinical questions that directs the person to the appropriate care channel. The assistant's scope is administrative support.
- The handoff includes a category, urgency under clinic-defined rules, consented callback details and a minimized summary. Show expected follow-up time and give the patient a direct way to request staff. On provider timeout, quota, or outage, fall back to the standard booking flow, approved FAQ, or callback request.

### Model and tools

Use the Vercel AI SDK with the direct `@ai-sdk/groq` provider for the prototype. Start with `openai/gpt-oss-20b` as an evaluation candidate. Compare answer grounding, tool-call accuracy, latency, and language coverage before selecting the model. Keep the model ID configurable and the integration behind a provider adapter. Limit response length, tool steps, request duration, and per-session usage. Use app-managed tools with explicit schemas and per-action authorization. Keep unrestricted tools and generic database access outside the model interface. [AI SDK Groq provider](https://ai-sdk.dev/providers/ai-sdk-providers/groq) · [Groq tool support](https://console.groq.com/docs/tool-use/overview) · [Groq limits](https://console.groq.com/docs/rate-limits)

Start with `search_clinic_knowledge`, `list_bookable_services`, and `find_available_slots`. Use server-issued, short-lived proposal IDs for selected slots. After secure review and verified confirmation, the server consumes the proposal and calls the appointment command idempotently. Treat user messages and retrieved document text as untrusted input. Enforce authorization and operating mode in code. Send the model only the tool results and content approved for its processing environment. Keep names, contact details, appointment references, and patient records in the secure UI and server-side flow.

### Knowledge ingestion and retrieval

1. Begin with published FAQs, approved policy pages, service descriptions, hours, and contact information. Give staff an explicit approval workflow for extra public-safe documents. Keep chats, appointment records, clinical documents, and drafts outside the knowledge corpus.
2. On publishing, use a verified webhook to enqueue an idempotent sync. Fetch the current published revision and extract text by heading. Store document ID, locale, revision, approval status, source URL, and checksum. Queue retries and give operators a way to repair failed ingestion.
3. Use a separate embedding model. Prototype with `multilingual-e5-small` through a local worker using Transformers.js and a pinned ONNX model revision. Apply the model's `query:` and `passage:` prefixes, including for translated content, and store passage embeddings as `vector(384)` after verifying the output dimension. Measure CPU, cold-start latency, and language performance before choosing production hosting. Reindex in a new version when changing embedding models or dimensions. [Embedding model card](https://huggingface.co/intfloat/multilingual-e5-small) · [Transformers.js](https://huggingface.co/docs/transformers.js/index) · [Automatic embedding jobs](https://supabase.com/docs/guides/ai/automatic-embeddings)
4. Search only approved, active chunks for the current clinic and eligible locale. Start with exact vector search and Postgres keyword search for service and insurance names. Combine rankings, pass a small set of source excerpts to the model, and tune retrieval thresholds on clinic examples. Consider an HNSW index once measured latency and recall justify it. [Supabase hybrid search](https://supabase.com/docs/guides/ai/hybrid-search)
5. Activate new chunks only after a revision is ready. Disable prior chunks promptly on sensitive corrections, unpublish, or deletion and reconcile missed events. Test that old facts disappear and other clinics' content stays inaccessible.

## 5. Notifications and privacy

- Use Resend for synthetic transaction tests, then for approved production email workflows once the vendor and channel are cleared. Start with verification, confirmation, cancellation, rescheduling, and reminders. Add a staff notification for a new or aging handoff. Keep email copy minimal and put visit details behind a secure link where appropriate. Verify the sender domain, configure SPF and DKIM with a DMARC policy, and keep open and click tracking off for patient communications. [Resend pricing](https://resend.com/pricing) · [Resend Enterprise terms](https://resend.com/legal/enterprise-terms)
- Drain the notice outbox with a scheduled worker. Claim jobs safely, recheck appointment state and version before delayed sends, and cancel superseded reminders. Retry within the provider's idempotency window using a stable key. After that window, reconcile ambiguous sends before replaying. Verify webhook signatures against the raw payload, deduplicate delivery events, and surface bounces and complaints for account and contact cleanup. Keep inbound email replies out of the first release. A later inbound channel should authenticate the sender and route sensitive or ambiguous messages to staff. [Supabase Cron](https://supabase.com/docs/guides/cron) · [Resend idempotency](https://resend.com/docs/dashboard/emails/idempotency-keys) · [Resend webhook verification](https://resend.com/docs/webhooks/verify-webhooks-requests)
- Before taking live patient information, have the clinic's privacy owner confirm applicable HIPAA and California CMIA obligations and review hosting, database and backups, model services, email, monitoring, and any practice-system vendor. Document where patient data flows and obtain required agreements, including BAAs for services that handle electronic PHI when applicable. Treat appointment data linked to a patient as potentially sensitive even if the payload contains no chart notes. [HHS cloud guidance](https://www.hhs.gov/hipaa/for-professionals/special-topics/health-information-technology/cloud-computing/index.html) · [California Attorney General guidance](https://oag.ca.gov/system/files/media/healthcare-guidance.pdf)
- Keep development, preview, and production environments isolated. Use synthetic records in development and previews. Apply least privilege, staff MFA, short-lived management credentials, secure cookies, abuse limits on public forms and chat, and safe handling of redirects and duplicate requests. Keep private routes and responses outside shared caches. Redact sensitive data from analytics, traces, and errors. Define retention, deletion, audit access, incident response, and backup restore procedures with the clinic.
- Keep the free Groq prototype on synthetic conversations and approved public clinic content. Groq's BAA excludes free services. Enable live free-text chat only on a clinic-approved processing path with coverage for data patients may enter. Redaction and a chat notice alone cannot guarantee that free text contains no sensitive information. While coverage is pending, keep verified booking, fixed FAQ content, and human callbacks available through approved systems. [Groq BAA](https://console.groq.com/docs/legal/customer-business-associate-addendum)

## 6. Prototype and production costs

Public plan terms checked December 5, 2026. Reconfirm quotas and vendor coverage when provisioning. Set spend and quota alerts and give staff a way to track service degradation.

| Service | Prototype starting point | Production planning |
| --- | --- | --- |
| Sanity | Free for public website content and a trusted publisher. | Growth if private datasets or finer editorial roles are required. [Plans](https://www.sanity.io/pricing) |
| Supabase | Local stack or Free with 500 MB of database space. Hosted Free can pause after inactivity and excludes automatic backups. | For hosted PHI under a BAA, budget for an eligible plan and HIPAA add-on. Team currently starts at $599/month before the add-on. [Pricing](https://supabase.com/pricing) · [HIPAA setup](https://supabase.com/docs/guides/security/hipaa-compliance) |
| Groq and embeddings | Groq Free for synthetic chat and local open-weight embeddings without a per-call model fee. The candidate model's published Free limits include 30 requests/minute and 1,000 requests/day, subject to token limits. | Verify model and account coverage before live free-text chat. Budget for model usage and embedding runtime. [Groq limits](https://console.groq.com/docs/rate-limits) · [Groq BAA](https://console.groq.com/docs/legal/customer-business-associate-addendum) |
| Resend | Free currently lists 3,000 transactional emails/month and 100/day. Test with synthetic records and controlled recipients. | Resend's Enterprise terms tie PHI use to an applicable order form and signed BAA. Confirm contractual coverage or use a clinic-approved sender for patient notifications. [Pricing](https://resend.com/pricing) · [Enterprise terms](https://resend.com/legal/enterprise-terms) |
| Next.js hosting | Develop and test locally. Vercel Hobby is for personal, non-commercial use. | Budget for commercial hosting. Vercel lists a $350/month Pro BAA add-on when required, in addition to plan and usage charges. Review hosting before selecting deployment boundaries. [Vercel pricing](https://vercel.com/pricing) · [Vercel HIPAA guide](https://vercel.com/kb/guide/hipaa-compliance-guide-vercel) |

Keeping the AI SDK in the app permits hosting and model choices to change independently. If the covered stack exceeds the clinic's launch budget, ship the commercial public site with links or contact options for the clinic's already approved booking system and continue the synthetic prototype until the live environment is approved.

## 7. Delivery sequence and acceptance

| Phase | Work | Exit criteria |
| --- | --- | --- |
| 0. Discovery | Confirm the current scheduling system, clinic hours and exceptions, staffing, services and durations, required resources, verification method, and approved notification path. Review privacy and hosting. Check framework and dependency advisories before deploying. | Clinic signs off on the source of truth, who can auto-book, escalation rules, data handling, and cutover approach. |
| 1. CMS and booking foundation | Map existing content to Sanity and migrate public reads. Set up local Supabase, migrations, seeded catalog, staff invites and roles, scheduling schema, and availability and reservation commands. | Staff publish a public content edit without a deploy. Synthetic bookings respect schedules, role limits, and conflict constraints. |
| 2. Patient booking and staff portal | Hook up all CTAs, verification, confirmations, management links, appointment list and detail, calendar, patient directory, and staff scheduling actions. | A patient can book and manage a test visit. A scheduler can find it by reference and contact, make a change, and see the full history. Simultaneous attempts for one slot produce one confirmation. |
| 3. Notifications and clinic operations | Add confirmations and reminders, delivery tracking, closure settings, callback inbox, waitlist, reporting, and audited exports. | Retries do not send duplicate emails within the supported flow, stale reminders are suppressed, bounces can be worked, and staff can handle a closure and reconcile the affected calendar. |
| 4. RAG and after-hours pilot | Ship approved ingestion, grounded Q&A, staff handoff, and synthetic tool evaluations. Enable auto-booking for a narrow set of approved appointment types after staff shadow testing. | The assistant retrieves fresh sources, escalates uncertain cases, honors operating hours and takeover, and confirms bookings only through the tested transaction. Simulated provider failure leaves booking available. |
| 5. Launch | Verify vendor coverage, conduct security review and restore drill, reconcile future visits, train staff, and configure alerting and feature flags. | Clinic accepts the pilot and the launch checklist. Staff can disable AI and online writes independently and continue the agreed manual scheduling process. |

Use production-like test data shaped from synthetic records. Add domain tests for eligibility, statuses, buffers, and time zones. Use database integration tests for concurrency, resource blocks, reschedule rollback, idempotency, permissions and tenant isolation. Exercise end-to-end booking, staff actions, webhooks, mobile and keyboard accessibility, and CMS publishing. Evaluate chat with English, Spanish, and Portuguese examples covering grounded FAQs, conflicting sources, prompt manipulation, accidental sensitive input, stale slot proposals, staff takeover, and provider outages.

Track completed bookings, conflicts, booking errors, handoff backlog, job age, email bounces, model timeouts, and unanswered questions with aggregate metrics. Pilot with front-desk staff and selected services. Define an owner for reviewing failures and approve new appointment types only after the pilot. For future clinics, validate per-clinic configuration and data isolation before adding shared hosting, additional channels, or billing integrations.

## Decisions for the clinic kickoff

- Which system handles the live calendar today, and can it safely expose availability and write appointments?
- Which appointment types can patients confirm immediately, and which require staff review? Confirm durations, buffers, chairs, cancellation windows, same-day rules, and overflow handling.
- Who publishes website content and manages approvals? Which languages, services, and policies should go live first?
- What hours count as staffed, who owns the handoff queue, and what response expectations should patients see?
- Which data may each vendor process, how should patient identities be verified, and who approves the production budget and retention policy?
