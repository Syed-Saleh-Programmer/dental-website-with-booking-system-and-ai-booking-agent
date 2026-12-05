# Clinic project progress

Last updated December 5, 2026.

## Current status

The existing Next.js site is the starting point for the [clinic plan](clinic-booking-plan.md). Milestone 1 foundation artifacts (policies, Supabase SQL migrations, synthetic seed data, and the server-side booking domain/service layer) are implemented and verified with unit tests. Live database execution is pending a local Docker or linked Supabase development instance.

| Milestone | Status | Evidence or next action |
| --- | --- | --- |
| Baseline cleanup and planning documents | Complete | TinaCMS was removed and dependencies were reinstalled. The clinic brief and implementation design are saved in this folder. |
| 1. Confirm clinic policies and build the booking foundation | In Progress | Documented service rules and acceptance scenarios in [booking-policies.md](booking-policies.md); created Supabase migrations (`0001`–`0003`) with `btree_gist` exclusion constraints, atomic booking/hold/reschedule/cancel/closure RPCs, RLS, admin+MFA invitation RPCs, and synthetic `seed.sql`; implemented `src/lib/server/booking/` and passed 15/15 domain unit tests and `tsc --noEmit`. Next: link a Supabase dev project (or install Docker for local Supabase) to push migrations and run the Postgres concurrency/RLS integration tests. |
| 2. Wire the site and CMS | Pending | Migrate public copy to Sanity and connect the existing forms to verified booking and request flows. |
| 3. Deliver the portal and notifications | Pending | Build the calendar, review queue, staff invitations, and Resend message workflows. |
| 4. Pilot RAG and after-hours support | Pending | Test approved clinic knowledge, eligibility-based fallback, and staff handoff with synthetic conversations. |
| 5. Approve live rollout | Pending | Verify vendor and launch settings, reconcile future appointments and schedule blocks if applicable, and test operations with the front desk. |

## Change log

### December 5, 2026

- Saved the [clinic plan](clinic-booking-plan.md), [implementation design](clinic-implementation-design.md), and [agent guidance](AGENTS.md). Verified that local links resolve and that the exported plans include the agreed calendar, booking approval, invitation, and provider decisions.
- Recorded earlier preparation. The production build passed with access to Google Fonts, all eight public routes returned HTTP 200, and the scan found no TinaCMS or background-video references. The earlier lint run reported five UI errors. The build also reported a social metadata warning.
- Documented Milestone 1 defaults and test scenarios in [booking-policies.md](booking-policies.md).
- Initialized `supabase/` (`config.toml`), created migrations `supabase/migrations/202612050001_initial_schema.sql`, `202612050002_booking_rpcs.sql`, and `202612050003_rls_and_invitations.sql`, and added synthetic seed data in `supabase/seed.sql`.
- Installed `@supabase/supabase-js`, `@supabase/ssr`, `zod`, `server-only`, and `vitest`, and added `.env.example`.
- Implemented `src/lib/server/supabase/server.ts` and `src/lib/server/booking/` (`types.ts`, `timezone.ts`, `availability.ts`, `validation.ts`, `service.ts`).
- Verification: `vitest run` passed 15/15 domain tests across 4 files (2 live Supabase integration tests skipped because `NEXT_PUBLIC_SUPABASE_URL` / `SUPABASE_SERVICE_ROLE_KEY` are not yet set); `tsc --noEmit` exited 0 with no errors.
- Unresolved setup blocker for live DB verification: `docker` is not installed on this host, so `supabase start` cannot run locally; `supabase` CLI is authenticated and ready to link/create a remote dev project once confirmed.

## Launch settings to confirm

- Set service duration, buffers, provider and chair requirements, review hold duration, and the response time shown to patients.
- Confirm staff and manager permissions and who handles specialized requests and after-hours handoffs.
- Verify the reported OpenRouter agreement and the approved Groq route against the production configuration. Review applicable coverage for Supabase, hosting, Resend, and monitoring with the clinic.
