import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getDefaultClinicContext } from "@/lib/server/booking/management";
import { hashToken } from "@/lib/server/booking/validation";
import { enqueueFrontDeskAlert } from "@/lib/server/email/outbox";
import { createServiceRoleClient } from "@/lib/server/supabase/server";

const HandoffSchema = z.object({
  sessionToken: z.string().min(8).max(128).optional(),
  name: z.string().trim().min(1, "Name is required.").max(100),
  email: z.string().trim().email().optional().or(z.literal("")),
  phone: z.string().trim().max(30).optional().or(z.literal("")),
  summary: z.string().trim().min(3, "Please tell us how we can help.").max(600),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => null);
    const parsed = HandoffSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          ok: false,
          code: "VALIDATION_ERROR",
          message: parsed.error.issues[0]?.message ?? "Invalid handoff details.",
        },
        { status: 400 }
      );
    }

    if (!parsed.data.email && !parsed.data.phone) {
      return NextResponse.json(
        {
          ok: false,
          code: "VALIDATION_ERROR",
          message: "Please provide an email address or phone number.",
        },
        { status: 400 }
      );
    }

    const db = createServiceRoleClient();
    const ctx = await getDefaultClinicContext(db);
    if (!ctx) {
      return NextResponse.json(
        { ok: false, code: "CLINIC_NOT_FOUND" },
        { status: 404 }
      );
    }

    let conversationId: string | null = null;
    if (parsed.data.sessionToken) {
      const { data: conv } = await db
        .from("conversations")
        .select("id")
        .eq("session_token_hash", hashToken(parsed.data.sessionToken))
        .maybeSingle();
      conversationId = conv?.id ?? null;

      if (conversationId) {
        await db
          .from("conversations")
          .update({ operating_mode: "human_takeover" })
          .eq("id", conversationId);
      }
    }

    const { data: createdCase, error } = await db
      .from("support_cases")
      .insert({
        clinic_id: ctx.clinicId,
        location_id: ctx.locationId,
        conversation_id: conversationId,
        case_type: "chat_handoff",
        urgency: "normal",
        status: "open",
        escalation_rule: "explicit_human_request",
        contact_name: parsed.data.name,
        contact_email: parsed.data.email || "",
        contact_phone: parsed.data.phone || "",
        summary: parsed.data.summary,
      })
      .select("id")
      .single();

    if (error) throw error;

    await enqueueFrontDeskAlert(db, {
      clinicId: ctx.clinicId,
      alertTitle: `Chat Handoff Request from ${parsed.data.name}`,
      alertSummary: parsed.data.summary,
      dedupeKey: `chat-handoff-form:${createdCase?.id ?? randomUUID()}`,
    });

    return NextResponse.json({ ok: true, caseId: createdCase.id }, { status: 201 });
  } catch (err) {
    console.error("[POST /api/chat/handoff] error:", err);
    return NextResponse.json(
      { ok: false, code: "INTERNAL_ERROR", message: "Unable to send handoff." },
      { status: 500 }
    );
  }
}
