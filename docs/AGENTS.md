# Agent guidance for clinic planning and progress

Follow the [root project instructions](../AGENTS.md) for repository conventions and framework documentation. Use these files to guide implementation and keep the project record current.

## Working documents

- [Client context](client-context-dr-ferrari.md) captures Dr. Cristiana Ferrari's verified practice profile, 36-hour schedule, reputation, and compliance blueprint from the client outreach brief & pitch deck.
- [Clinic plan](clinic-booking-plan.md) records the product scope, agreed behavior, and launch settings.
- [Implementation design](clinic-implementation-design.md) defines the architecture, service contracts, milestones, and acceptance checks.
- [Booking policies](booking-policies.md) defines the verified hours, service catalog, holds, and role matrix.
- [Progress log](progress.md) records what changed, how it was verified, and what remains.

## Working on a milestone

1. Read the relevant plan section and the current progress before editing. Inspect the existing code and the version-matched framework docs.
2. Make the smallest change that completes the requested milestone or agreed slice. Preserve existing public URLs and verify the normal user flow. Use synthetic clinic data for local work, previews, and automated checks.
3. Record the date, changes, verification results, unresolved issues, and next action in the progress log. Mark a milestone complete when its acceptance checks pass. Update the plan and design when scope or an agreed decision changes.

## Decisions to carry into implementation

- Sanity owns public site content. Supabase owns appointments, availability, staff roles, and booking history. Website forms, staff tools, and chat share one server-side booking service.
- A routine checkup confirms only after it reserves an available slot. A specialized request temporarily holds its slot for staff review. Approval confirms a valid hold. Rejection or expiry releases it.
- Only admins can invite staff and managers or change invitation access. Enforce role and clinic scope in server operations and database policies.
- Use `openai/gpt-oss-120b` through Groq, with OpenRouter as the fallback for eligible requests. The clinic reports written coverage for its OpenRouter route. Verify the signed scope against production accounts, endpoints, and upstream providers before sending live patient data. Keep secure booking and staff handoff available during a model outage.
- Verify applicable vendor coverage and clinic privacy controls before handling live patient data. Keep secrets, private agreements, patient identifiers, and chat transcripts out of these files and development fixtures.
