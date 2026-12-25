import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import {
  convertToModelMessages,
  createUIMessageStream,
  createUIMessageStreamResponse,
  stepCountIs,
  streamText,
  type UIMessage,
} from "ai";
import { buildBaseClinicSystemPrompt } from "@/config/clinic";
import {
  evaluateEscalationRules,
  getHumanTakeoverHoldingMessage,
} from "@/lib/server/ai/escalation-rules";
import { resolveChatModelCandidates } from "@/lib/server/ai/provider";
import { createClinicAgentTools } from "@/lib/server/ai/tools";
import { getDefaultClinicContext } from "@/lib/server/booking/management";
import { hashToken } from "@/lib/server/booking/validation";
import { enqueueFrontDeskAlert } from "@/lib/server/email/outbox";
import { createServiceRoleClient } from "@/lib/server/supabase/server";

function extractLatestUserText(messages: UIMessage[]): string {
  for (let i = messages.length - 1; i >= 0; i--) {
    if (messages[i].role === "user") {
      return messages[i].parts
        .filter((p): p is { type: "text"; text: string } => p.type === "text")
        .map((p) => p.text)
        .join(" ")
        .trim();
    }
  }
  return "";
}

function streamStaticAssistantReply(text: string): Response {
  const partId = `txt-${randomUUID()}`;
  const stream = createUIMessageStream({
    execute: ({ writer }) => {
      writer.write({ type: "text-start", id: partId });
      writer.write({ type: "text-delta", id: partId, delta: text });
      writer.write({ type: "text-end", id: partId });
    },
  });
  return createUIMessageStreamResponse({ stream });
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json().catch(() => null)) as {
      messages?: UIMessage[];
      sessionToken?: string;
      locale?: "en" | "es" | "pt";
    } | null;

    if (!body || !Array.isArray(body.messages) || body.messages.length === 0) {
      return NextResponse.json(
        { ok: false, code: "VALIDATION_ERROR", message: "Chat messages are required." },
        { status: 400 }
      );
    }

    const locale: "en" | "es" | "pt" =
      body.locale === "es" || body.locale === "pt" ? body.locale : "en";
    const sessionToken =
      typeof body.sessionToken === "string" && body.sessionToken.length >= 8
        ? body.sessionToken
        : randomUUID();
    const sessionHash = hashToken(sessionToken);

    const db = createServiceRoleClient();
    const ctx = await getDefaultClinicContext(db);
    if (!ctx) {
      return NextResponse.json(
        { ok: false, code: "CLINIC_NOT_FOUND" },
        { status: 404 }
      );
    }

    const { data: clinicRow } = await db
      .from("clinics")
      .select("ai_support_enabled")
      .eq("id", ctx.clinicId)
      .maybeSingle();

    const aiEnabled = clinicRow?.ai_support_enabled ?? true;

    // Load or initialize conversation record
    let { data: conversation } = await db
      .from("conversations")
      .select("id, operating_mode, status")
      .eq("session_token_hash", sessionHash)
      .maybeSingle();

    if (!conversation) {
      const { data: createdConv, error: convErr } = await db
        .from("conversations")
        .insert({
          clinic_id: ctx.clinicId,
          session_token_hash: sessionHash,
          locale,
          operating_mode: aiEnabled ? "after_hours_ai" : "staff_inbox",
          status: "active",
        })
        .select("id, operating_mode, status")
        .single();

      if (convErr || !createdConv) throw convErr ?? new Error("Failed to create conversation");
      conversation = createdConv;
    }

    const latestUserText = extractLatestUserText(body.messages);
    if (latestUserText) {
      await db.from("conversation_messages").insert({
        clinic_id: ctx.clinicId,
        conversation_id: conversation.id,
        sender_role: "patient",
        content: latestUserText,
      });
    }

    // 1. If staff took over or clinic paused AI, never invoke LLM
    if (!aiEnabled || conversation.operating_mode === "human_takeover") {
      const holdingReply = getHumanTakeoverHoldingMessage(locale);
      await db.from("conversation_messages").insert({
        clinic_id: ctx.clinicId,
        conversation_id: conversation.id,
        sender_role: "system",
        content: holdingReply,
      });
      return streamStaticAssistantReply(holdingReply);
    }

    // 2. Deterministic rule-based escalation BEFORE calling any LLM
    const ruleResult = evaluateEscalationRules({
      text: latestUserText,
      locale,
    });

    if (ruleResult.triggered && ruleResult.responseText) {
      const { data: createdCase } = await db
        .from("support_cases")
        .insert({
          clinic_id: ctx.clinicId,
          location_id: ctx.locationId,
          conversation_id: conversation.id,
          case_type: "chat_handoff",
          urgency: ruleResult.urgency ?? "normal",
          status: "open",
          escalation_rule: ruleResult.ruleId ?? "rule_triggered",
          summary: `Rule '${ruleResult.ruleId}' triggered by patient message: "${latestUserText.slice(0, 220)}"`,
        })
        .select("id")
        .maybeSingle();

      if (ruleResult.setHumanTakeover) {
        await db
          .from("conversations")
          .update({ operating_mode: "human_takeover" })
          .eq("id", conversation.id);
      }

      await db.from("conversation_messages").insert({
        clinic_id: ctx.clinicId,
        conversation_id: conversation.id,
        sender_role: "system",
        content: ruleResult.responseText,
      });

      await enqueueFrontDeskAlert(db, {
        clinicId: ctx.clinicId,
        alertTitle:
          ruleResult.urgency === "urgent"
            ? `URGENT Escalation (${ruleResult.ruleId})`
            : `Staff Handoff (${ruleResult.ruleId})`,
        alertSummary: latestUserText.slice(0, 240),
        dedupeKey: `rule:${createdCase?.id ?? randomUUID()}`,
      });

      return streamStaticAssistantReply(ruleResult.responseText);
    }

    // 3. Resolve Vercel AI SDK model candidates (primary + fallback)
    const candidates = resolveChatModelCandidates();
    if (candidates.length === 0) {
      const offlineMsg =
        locale === "es"
          ? "Nuestro asistente en línea no está disponible ahora. Puedes reservar directamente en /book o llamarnos al (310) 642-5999."
          : locale === "pt"
            ? "Nosso assistente online está indisponível no momento. Você pode agendar diretamente em /book ou ligar para (310) 642-5999."
            : "Our virtual assistant is temporarily unavailable. You can book directly at /book or call our Culver City office at (310) 642-5999.";
      return streamStaticAssistantReply(offlineMsg);
    }

    const tools = createClinicAgentTools({
      db,
      clinicId: ctx.clinicId,
      locationId: ctx.locationId,
      timezone: ctx.timezone,
      locale,
      conversationId: conversation.id,
    });

    const systemPrompt = buildBaseClinicSystemPrompt({
      locale,
      operatingMode: conversation.operating_mode,
    });

    const modelMessages = await convertToModelMessages(
      body.messages.slice(-14),
      { tools }
    );

    let lastErr: unknown = null;
    for (const candidate of candidates) {
      try {
        const result = streamText({
          model: candidate.model,
          system: systemPrompt,
          messages: modelMessages,
          tools,
          stopWhen: stepCountIs(5),
          maxOutputTokens: 700,
          onFinish: async ({ text }) => {
            if (text && text.trim()) {
              await db.from("conversation_messages").insert({
                clinic_id: ctx.clinicId,
                conversation_id: conversation.id,
                sender_role: "assistant",
                content: text.trim(),
              });
            }
          },
        });

        return result.toUIMessageStreamResponse();
      } catch (err) {
        lastErr = err;
        console.error(`[POST /api/chat] provider ${candidate.label} failed:`, err);
      }
    }

    console.error("[POST /api/chat] all providers failed:", lastErr);
    return streamStaticAssistantReply(
      "I'm having trouble connecting right now. You can book immediately on our /book page or call (310) 642-5999 for assistance."
    );
  } catch (err) {
    console.error("[POST /api/chat] unhandled error:", err);
    return NextResponse.json(
      { ok: false, code: "CHAT_UNAVAILABLE", message: "Chat service unavailable." },
      { status: 503 }
    );
  }
}
