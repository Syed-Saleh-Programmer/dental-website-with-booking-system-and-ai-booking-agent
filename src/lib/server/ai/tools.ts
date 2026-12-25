import "server-only";
import { createHmac } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { tool } from "ai";
import { z } from "zod";
import { BookingService } from "../booking/service";
import { addLocalDays, utcToLocalParts } from "../booking/timezone";
import { enqueueFrontDeskAlert } from "../email/outbox";
import { retrieveClinicKnowledge } from "./retrieval";

export interface SlotProposalPayload {
  proposalToken: string;
  serviceKey: string;
  serviceName: string;
  bookingMode: "auto_confirm" | "staff_review";
  durationMinutes: number;
  startsAt: string;
  endsAt: string;
  localDate: string;
  localTimeLabel: string;
  timezone: string;
  expiresAt: string;
}

export function signBookingProposal(payload: Omit<SlotProposalPayload, "proposalToken">): string {
  const secret =
    process.env.AI_PROPOSAL_SECRET ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    "dev-proposal-secret";
  const body = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = createHmac("sha256", secret).update(body).digest("base64url");
  return `${body}.${sig}`;
}

export function createClinicAgentTools(params: {
  db: SupabaseClient;
  clinicId: string;
  locationId: string;
  timezone: string;
  locale: "en" | "es" | "pt";
  conversationId: string;
}) {
  const { db, clinicId, locationId, timezone, locale, conversationId } = params;
  const bookingService = new BookingService(db);

  return {
    search_clinic_knowledge: tool({
      description:
        "Search Dr. Ferrari's approved clinic knowledge base (policies, FAQs, services, financing, pre/post-op care) using hybrid semantic + keyword search. Always use this before answering clinic policy or treatment questions.",
      inputSchema: z.object({
        query: z.string().min(2).max(300).describe("The patient question or search keywords."),
      }),
      execute: async ({ query }) => {
        const res = await retrieveClinicKnowledge(db, {
          clinicId,
          locale,
          query,
          matchCount: 4,
          minSimilarity: 0.22,
        });

        return {
          configured: res.configured,
          grounded: res.chunks.length > 0,
          matches: res.chunks.map((c) => ({
            title: c.title,
            heading: c.heading,
            sourceUrl: c.sourceUrl,
            excerpt: c.content,
            score: Number(c.score.toFixed(3)),
          })),
        };
      },
    }),

    list_bookable_services: tool({
      description:
        "List active dental services available for online booking, including duration and whether each confirms immediately or holds a slot for staff review.",
      inputSchema: z.object({}),
      execute: async () => {
        const services = await bookingService.listBookableServices(clinicId);
        return {
          services: services.map((s) => ({
            serviceKey: s.serviceKey,
            name: s.name,
            category: s.category,
            bookingMode: s.bookingMode,
            durationMinutes: s.durationMinutes,
          })),
        };
      },
    }),

    find_available_slots: tool({
      description:
        "Find real-time available appointment slots in clinic-local Pacific Time (America/Los_Angeles) for a specific serviceKey and date range.",
      inputSchema: z.object({
        serviceKey: z.string().min(1).describe("Service key from list_bookable_services."),
        fromDate: z
          .string()
          .regex(/^\d{4}-\d{2}-\d{2}$/)
          .optional()
          .describe("Start date YYYY-MM-DD in clinic timezone (defaults to today)."),
        daysAhead: z
          .number()
          .int()
          .min(1)
          .max(14)
          .default(5)
          .describe("Number of days to search ahead (1-14)."),
      }),
      execute: async ({ serviceKey, fromDate, daysAhead }) => {
        const todayLocal = utcToLocalParts(new Date(), timezone).localDate;
        const start = fromDate && fromDate >= todayLocal ? fromDate : todayLocal;
        const end = addLocalDays(start, Math.min(daysAhead, 14) - 1);

        const result = await bookingService.getAvailableSlots({
          clinicId,
          locationId,
          serviceKey,
          fromDate: start,
          toDate: end,
        });

        if (!result.ok) {
          return { ok: false, code: result.code, message: result.message, slots: [] };
        }

        return {
          ok: true,
          timezone,
          slots: result.data.slice(0, 12).map((s) => ({
            startsAt: s.startsAt,
            endsAt: s.endsAt,
            localDate: s.localDate,
            localTimeLabel: s.localTimeLabel,
            bookingMode: s.bookingMode,
          })),
        };
      },
    }),

    propose_booking_slot: tool({
      description:
        "Create a short-lived booking proposal card for a selected slot so the patient can securely enter contact details and confirm the visit in the first-party booking panel.",
      inputSchema: z.object({
        serviceKey: z.string().min(1),
        startsAt: z.string().datetime({ offset: true }),
      }),
      execute: async ({ serviceKey, startsAt }) => {
        const services = await bookingService.listBookableServices(clinicId);
        const svc = services.find((s) => s.serviceKey === serviceKey);
        if (!svc) {
          return { ok: false, message: "Selected service is unavailable." };
        }

        const localParts = utcToLocalParts(new Date(startsAt), timezone);
        const avail = await bookingService.getAvailableSlots({
          clinicId,
          locationId,
          serviceKey,
          fromDate: localParts.localDate,
          toDate: localParts.localDate,
        });

        if (!avail.ok) {
          return { ok: false, message: avail.message };
        }

        const matchingSlot = avail.data.find((s) => s.startsAt === startsAt);
        if (!matchingSlot) {
          return {
            ok: false,
            message: "That slot is no longer available. Please choose another open time.",
          };
        }

        const unsignedPayload = {
          serviceKey: svc.serviceKey,
          serviceName: svc.name,
          bookingMode: svc.bookingMode,
          durationMinutes: svc.durationMinutes,
          startsAt: matchingSlot.startsAt,
          endsAt: matchingSlot.endsAt,
          localDate: matchingSlot.localDate,
          localTimeLabel: matchingSlot.localTimeLabel,
          timezone,
          expiresAt: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
        };

        const proposal: SlotProposalPayload = {
          ...unsignedPayload,
          proposalToken: signBookingProposal(unsignedPayload),
        };

        return { ok: true, proposal };
      },
    }),

    request_staff_handoff: tool({
      description:
        "Escalate a sensitive, complex, billing/insurance, clinical, or human-requested conversation to the clinic front desk and pause autonomous AI replies if requested.",
      inputSchema: z.object({
        reasonRule: z.string().min(2).max(80),
        urgency: z.enum(["normal", "urgent"]).default("normal"),
        summary: z.string().min(5).max(500),
        contactName: z.string().max(100).optional(),
        contactEmail: z.string().max(120).optional(),
        contactPhone: z.string().max(40).optional(),
        pauseAiForTakeover: z.boolean().default(true),
      }),
      execute: async (input) => {
        const { data: createdCase, error } = await db
          .from("support_cases")
          .insert({
            clinic_id: clinicId,
            location_id: locationId,
            conversation_id: conversationId,
            case_type: "chat_handoff",
            urgency: input.urgency,
            status: "open",
            escalation_rule: input.reasonRule,
            contact_name: input.contactName ?? "",
            contact_email: input.contactEmail ?? "",
            contact_phone: input.contactPhone ?? "",
            summary: input.summary,
          })
          .select("id")
          .single();

        if (error) {
          return { ok: false, message: "Unable to record staff handoff." };
        }

        if (input.pauseAiForTakeover) {
          await db
            .from("conversations")
            .update({ operating_mode: "human_takeover" })
            .eq("id", conversationId);
        }

        await enqueueFrontDeskAlert(db, {
          clinicId,
          alertTitle:
            input.urgency === "urgent"
              ? `Urgent Chat Handoff (${input.reasonRule})`
              : `Staff Chat Handoff (${input.reasonRule})`,
          alertSummary: input.summary,
          dedupeKey: `handoff:${createdCase.id}`,
        });

        return {
          ok: true,
          caseId: createdCase.id,
          humanTakeoverEnabled: input.pauseAiForTakeover,
        };
      },
    }),
  };
}
