# Client Context: Dr. Cristiana Ferrari, DDS (Culver City, CA)

Last updated: December 8, 2026  
Sources: `Client Outreach / Dr Cristiana Ferrari / Dr_Ferrari_Clinic_Knowledge_Brief.pdf` & `Pitch Deck.pptx`

This document preserves the verified clinical profile, patient sentiment, service scope, technical architecture, and compliance requirements for building and operating the Culver City practice platform.

---

## 1. Practice Profile & Contact Details

| Field | Verified Value |
| --- | --- |
| **Doctor** | Dr. Cristiana Ferrari, DDS (graduated 1989; 20+ years in solo practice in Culver City; patients since 2001) |
| **Practice Name** | Cristiana Ferrari, DDS (Cosmetic & Family Dentistry) / Culver City Family Dental Center |
| **Address** | 5859 Uplander Way, Culver City, CA 90230 (West Los Angeles) |
| **Phone** | `(310) 642-5999` |
| **Languages** | English, Spanish (`Español`), Portuguese (`Português`) |
| **Status** | Actively operating and accepting new patients |
| **Core Services** | Porcelain Veneers, Lumineers, Invisalign, ZOOM Whitening, Dental Implants, Crowns & Bridges, Botox for TMJ, Emergency Dental Care, Family Hygiene/Cleanings |
| **Financing** | CareCredit and Cherry flexible financing, plus major PPO dental insurance |

### Verified Operating Hours (36 Clinical Hours / Week)

| Day | Local Hours (`America/Los_Angeles`) |
| --- | --- |
| Monday | `9:00 AM – 6:00 PM` |
| Tuesday – Thursday | `8:00 AM – 5:00 PM` |
| Friday | `8:00 AM – 1:00 PM` |
| Saturday – Sunday | Closed |

### Estimated Practice Volume

| Metric | Estimate |
| --- | --- |
| Active patients | ~1,200 – 1,800 |
| Visits per week | ~45 – 70 |
| Visits per 26 weeks | ~1,150 – 1,800 |
| New patients per month | ~12 – 25 |

---

## 2. Legacy Audit & Strategic Context

1. **Previous Digital Gaps:**
   - `dentistculvercity.net` ran unencrypted HTTP (`Not Secure` browser warnings), 2010-era HTML table layout, broken copy (`"Beverly Hills Dentist Appointment Form"` on a Culver City site), treatment spelling errors, and a static contact form with no real-time booking.
   - `drcrisferrari.com` had an abandoned 2010 WordPress blog targeted by automated pharmaceutical SEO spam.
   - Zero active social channels (dormant Facebook page, unclaimed Instagram location tag); patient acquisition comes from Google search, directories, and word-of-mouth.
2. **Existing Clinical Workflow Continuity:**
   - The practice runs an on-premise Windows PMS (likely Dentrix or Eaglesoft) with Demandforce for legacy PMS reminders and review collection.
   - **V1 Goal:** Launch an HTTPS-secured website, real-time online consult/appointment booking synced to Google Calendar + Gmail/Resend + front-desk SMS/email alerts, and a 24/7 trilingual (`EN` / `ES` / `PT`) AI receptionist—with **zero disruption** to the clinic's on-premise PMS.
   - **V2 Scale Path:** Two-way write-back via Open Dental REST API or Sikka ONE / NexHealth Synchronizer when the clinic is ready.

---

## 3. Reputation, Patient Sentiment & Brand Tone

- **Rating & Volume:** ~5.0 / 5.0 across **330+ combined reviews** (`237` on Google, `90+` verified appointment reviews on Demandforce with a `98.6%` recommendation rate, plus Yelp reviews).
- **What Patients Love:**
  - Gentle, pain-free touch
  - Great with anxious / nervous patients
  - Honest, conservative clinical recommendations (no aggressive upselling)
  - Warm, multilingual staff (`English`, `Spanish`, `Portuguese`)
- **Rare Friction Point:** Occasional front-desk billing / insurance communication confusion in isolated feedback.
- **Brand Tone & UX Guidelines:**
  - Calm, trustworthy, gentle, unhurried, and honest.
  - Avoid aggressive "salesy" hype, countdown timers, or pushy banners.
  - Showcase verified five-star reviews, smile gallery/before-after results, anxiety-free care wording, and simple CareCredit & Cherry financing explanations.

---

## 4. Technical & Adapter Architecture Decisions

1. **Standalone First, Multi-Tenant Ready:**
   - Centralize clinic metadata, hours, services, and Layer 1 AI prompt config in `src/config/clinic.ts`, while keeping every operational Supabase table scoped by `clinic_id` (`culver-city`).
2. **Adapter Pattern for External Providers:**
   - **Calendar (`CalendarProviderAdapter`):** Google Calendar OAuth2 two-way sync (outbound booking events + inbound busy-block exclusion) and universal RFC-5545 `.ics` invites & private subscription feed. *(Microsoft Outlook excluded by project direction.)*
   - **Email (`EmailProviderAdapter`):** Gmail API OAuth2 adapter and Resend adapter, selectable per clinic/environment, sharing one transactional `notification_jobs` outbox with `.ics` attachments and scheduled 24h & 2h reminders.
   - **SMS (`SmsProviderAdapter`):** Twilio REST adapter for instant front-desk booking/handoff alerts and opt-in patient reminders (`<=160` plain ASCII chars, zero clinical PHI).
3. **Hybrid AI Knowledge Architecture (Dual Storage + `pgvector` RAG):**
   - **Layer 1 (Always in System Prompt, ~600 tokens):** Warm, gentle, trilingual (`EN` / `ES` / `PT`) receptionist persona; Culver City address & verified Mon–Fri hours; strict medical safety guardrails; booking & handoff tool rules.
   - **Layer 2 (Supabase Storage + `pgvector` RAG):**
     - Dedicated **AI Knowledge Base** section in the Staff Portal (`/staff/knowledge`) allowing admins/managers to upload **PDFs, images, or text/Markdown** (plus sync published Sanity CMS content).
     - Raw uploaded files are stored in private Supabase Storage (`clinic-knowledge-files`), extracted to structured Markdown (multimodal PDF/image extraction), chunked (~1,000 chars, 200 overlap), embedded (`vector(1536)`), and indexed in `knowledge_chunks` with HNSW cosine + Postgres FTS hybrid search (`match_clinic_knowledge`).
4. **Vercel AI SDK Agent & Rule-Based Escalation / Human Takeover:**
   - Deterministic rule engine (`src/lib/server/ai/escalation-rules.ts`) intercepts clinical emergencies, diagnosis/prescription requests, billing/insurance disputes, complaints/legal concerns, explicit human requests, and low-confidence queries—routing them directly to `support_cases` and staff takeover rather than letting the LLM improvise.

---

## 5. Compliance & Legal Checklist

- **HIPAA & BAAs:** Verify signed BAAs with production hosting, database, email, voice/chat, and AI providers before processing live patient PHI. Keep Resend open/click tracking disabled. Avoid sensitive PHI in standard SMS bodies and external calendar summaries (use booking references and secure `/booking/manage` links).
- **California Privacy (CCPA / CMIA):** Publish and link a clear CCPA/CMIA privacy notice (`/privacy`) covering online booking, communication consent, and deletion/access requests.
- **SMS Compliance (Twilio):** Complete **A2P 10DLC** campaign registration before sending automated U.S. SMS in production; enforce `sms_opt_in` checks and plain ASCII `<=160` characters.
