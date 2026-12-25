import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { syncSanityKnowledgeToRag } from "@/lib/server/ai/ingest";
import { retrieveClinicKnowledge } from "@/lib/server/ai/retrieval";
import { requireStaffApiContext } from "@/lib/server/staff/auth";
import { createServiceRoleClient } from "@/lib/server/supabase/server";

const KnowledgeJobBodySchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("sync_sanity"),
  }),
  z.object({
    action: z.literal("test_query"),
    query: z.string().trim().min(2).max(500),
    locale: z.enum(["en", "es", "pt"]).default("en"),
  }),
]);

export async function POST(request: NextRequest) {
  const cronSecret = process.env.CRON_SECRET;
  const authHeader = request.headers.get("authorization");
  const isCron = Boolean(cronSecret && authHeader === `Bearer ${cronSecret}`);

  let clinicId: string | undefined;
  if (!isCron) {
    const auth = await requireStaffApiContext({ roles: ["admin", "manager"] });
    if (!auth.ok) return auth.response;
    clinicId = auth.ctx.clinicId;
  }

  try {
    const db = createServiceRoleClient();
    const rawBody = await request.json().catch(() => ({ action: "sync_sanity" }));
    const parsed = KnowledgeJobBodySchema.safeParse(rawBody);

    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, code: "VALIDATION_ERROR", message: "Invalid knowledge action." },
        { status: 400 }
      );
    }

    if (!clinicId) {
      const { data: clinic } = await db
        .from("clinics")
        .select("id")
        .eq("slug", "culver-city")
        .maybeSingle();
      clinicId = clinic?.id;
    }

    if (!clinicId) {
      return NextResponse.json(
        { ok: false, code: "CLINIC_NOT_FOUND" },
        { status: 404 }
      );
    }

    if (parsed.data.action === "test_query") {
      const retrieval = await retrieveClinicKnowledge(db, {
        clinicId,
        locale: parsed.data.locale,
        query: parsed.data.query,
        matchCount: 5,
      });
      return NextResponse.json({ ok: true, ...retrieval });
    }

    const syncResult = await syncSanityKnowledgeToRag(db, clinicId);

    // Mark pending Sanity knowledge_jobs as completed
    await db
      .from("knowledge_jobs")
      .update({ status: "completed", last_error: null })
      .eq("clinic_id", clinicId)
      .eq("status", "pending");

    return NextResponse.json({ ok: true, ...syncResult });
  } catch (err) {
    console.error("[POST /api/jobs/knowledge] error:", err);
    return NextResponse.json(
      {
        ok: false,
        code: "INTERNAL_ERROR",
        message: err instanceof Error ? err.message : "Knowledge job failed.",
      },
      { status: 500 }
    );
  }
}
