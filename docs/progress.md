# Clinic project progress

Last updated December 5, 2026.

## Current status

Milestone 1 is **Complete** on the connected Supabase project (`clinic-booking-system`, `ejgvstdlbqoqezspzaxw`). Milestone 2's patient booking flow, API endpoints, public CTA wiring, metadata/OG fix, and Sanity schema/webhook scaffolding are implemented and verified with `next build`. Connecting live Sanity credentials (`NEXT_PUBLIC_SANITY_PROJECT_ID`, `SANITY_WEBHOOK_SECRET`) will complete CMS live publishing, followed by Milestone 3 (Staff Portal & Resend Notifications).

| Milestone | Status | Evidence or next action |
| --- | --- | --- |
| Baseline cleanup and planning documents | Complete | TinaCMS was removed and dependencies were reinstalled. The clinic brief and implementation design are saved in this folder. |
| 1. Confirm clinic policies and build the booking foundation | Complete | Policies and acceptance scenarios documented in [booking-policies.md](booking-policies.md). Migrations `0001`–`0004` and synthetic `seed.sql` applied to Supabase (`ejgvstdlbqoqezspzaxw`). Security advisor lints resolved (0 warnings/errors). Transactional smoke tests passed on live Postgres (auto-confirm, `SLOT_CONFLICT` exclusion constraint, idempotency replay, hold expiry under clock check, reschedule conflict rollback). Domain unit tests (15/15) and `tsc --noEmit` passed. |
| 2. Wire the site and CMS | In Progress | Implemented `/api/booking/*` (`services`, `slots`, `create`, `callback`, `manage/lookup`, `manage/reschedule`, `manage/cancel`), `/book` and `/booking/manage` flows, wired Hero/Contact/Header/Service CTAs without PII in URLs, fixed `metadataBase` + `/opengraph-image`, and added `studio/schemas/index.ts`, `src/lib/server/content/clinic-content.ts`, and `/api/webhooks/sanity`. Verified `next build` (0 warnings, 22 routes) and `vitest run` (15 passed). Next: add Sanity project credentials to verify live CMS publishing, or proceed to Milestone 3 (staff portal + Resend). |
| 3. Deliver the portal and notifications | Pending | Build the calendar, review queue, staff invitations, and Resend message workflows. |
| 4. Pilot RAG and after-hours support | Pending | Test approved clinic knowledge, eligibility-based fallback, and staff handoff with synthetic conversations. |
| 5. Approve live rollout | Pending | Verify vendor and launch settings, reconcile future appointments and schedule blocks if applicable, and test operations with the front desk. |

## Change log

### December 5, 2026

- Saved the [clinic plan](clinic-booking-plan.md), [implementation design](clinic-implementation-design.md), and [agent guidance](AGENTS.md). Verified that local links resolve and that the exported plans include the agreed calendar, booking approval, invitation, and provider decisions.
- Recorded earlier preparation. The production build passed with access to Google Fonts, all eight public routes returned HTTP 200, and the scan found no TinaCMS or background-video references. The earlier lint run reported five UI errors. The build also reported a social metadata warning.
- Documented Milestone 1 defaults and test scenarios in [booking-policies.md](booking-policies.md).
- Initialized `supabase/` (`config.toml`), created migrations `supabase/migrations/202612050001_initial_schema.sql`, `202612050002_booking_rpcs.sql`, `202612050003_rls_and_invitations.sql`, and `202612050004_security_and_perf_hardening.sql`, and added synthetic seed data in `supabase/seed.sql`.
- Applied all 4 migrations and synthetic seed to the connected Supabase project `ejgvstdlbqoqezspzaxw`. Verified 0 security warnings/errors from Supabase security advisors and verified live Postgres booking/hold/reschedule/idempotency/conflict transactions via SQL assertion block.
- Configured `.env.local` with the connected Supabase project URL and publishable/anon keys (`SUPABASE_SERVICE_ROLE_KEY` is already configured on Vercel production).
- Implemented Milestone 2 public booking routes (`/api/booking/services`, `slots`, `create`, `callback`, `manage/lookup`, `manage/reschedule`, `manage/cancel`), guest booking/management UI (`/book`, `/booking/manage`), Hero/Contact/Header/Service CTA wiring, `metadataBase` + `/opengraph-image`, Sanity schemas (`studio/schemas/index.ts`), content loader, and signed `/api/webhooks/sanity`.
- Verification: `tsc --noEmit` passed (exit 0), `vitest run` passed 15/15 domain tests (2 skipped without local `SUPABASE_SERVICE_ROLE_KEY`), and `next build` passed with zero social metadata warnings across all 22 generated routes.
