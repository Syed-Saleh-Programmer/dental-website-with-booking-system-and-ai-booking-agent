import { NextRequest, NextResponse } from "next/server";
import { syncSanityKnowledgeToRag } from "@/lib/server/ai/ingest";
import { pullCalendarBusyBlocks } from "@/lib/server/calendar/registry";
import { drainNotificationJobs } from "@/lib/server/email/outbox";
import { createServiceRoleClient } from "@/lib/server/supabase/server";

async function runMaintenance(request: NextRequest) {
  const cronSecret = process.env.CRON_SECRET;
  const authHeader = request.headers.get("authorization");
  if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json(
      { ok: false, code: "UNAUTHORIZED", message: "Invalid cron authorization." },
      { status: 401 }
    );
  }

  try {
    const db = createServiceRoleClient();

    // 1. Expire stale specialized treatment holds
    const { data: expiredCount } = await db.rpc("expire_stale_booking_holds");

    // 2. Pull Google Calendar busy blocks & drain due notifications for each clinic
    const { data: clinics } = await db.from("clinics").select("id");
    const calendarResults = [];
    for (const c of clinics ?? []) {
      const calRes = await pullCalendarBusyBlocks(db, c.id).catch((err) => ({
        connectionsSynced: 0,
        blocksStored: 0,
        errors: [err instanceof Error ? err.message : "Calendar sync failed"],
      }));
      calendarResults.push({ clinicId: c.id, ...calRes });

      // Process pending Sanity knowledge_jobs if any exist
      const { data: pendingKnowledgeJobs } = await db
        .from("knowledge_jobs")
        .select("id")
        .eq("clinic_id", c.id)
        .eq("status", "pending")
        .limit(1);

      if (pendingKnowledgeJobs && pendingKnowledgeJobs.length > 0) {
        await syncSanityKnowledgeToRag(db, c.id)
          .then(() =>
            db
              .from("knowledge_jobs")
              .update({ status: "completed", last_error: null })
              .eq("clinic_id", c.id)
              .eq("status", "pending")
          )
          .catch((err) => console.error("[maintenance:knowledge]", err));
      }
    }

    // 3. Drain due confirmation emails, reminders (24h/2h), and SMS alerts
    const outbox = await drainNotificationJobs(db, { limit: 50 });

    return NextResponse.json({
      ok: true,
      expiredHolds: expiredCount ?? 0,
      calendarResults,
      outbox,
    });
  } catch (err) {
    console.error("[/api/jobs/maintenance] error:", err);
    return NextResponse.json(
      { ok: false, code: "INTERNAL_ERROR", message: "Maintenance job failed." },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  return runMaintenance(request);
}

export async function POST(request: NextRequest) {
  return runMaintenance(request);
}
