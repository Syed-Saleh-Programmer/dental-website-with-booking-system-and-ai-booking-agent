import { NextRequest, NextResponse } from "next/server";
import { createServiceRoleClient } from "@/lib/server/supabase/server";
import { drainNotificationJobs } from "@/lib/server/email/outbox";
import { requireStaffApiContext } from "@/lib/server/staff/auth";

export async function POST(request: NextRequest) {
  const cronSecret = process.env.CRON_SECRET;
  const authHeader = request.headers.get("authorization");
  const isCron = Boolean(
    cronSecret && authHeader === `Bearer ${cronSecret}`
  );

  let clinicId: string | undefined;
  if (!isCron) {
    const auth = await requireStaffApiContext({ roles: ["admin", "manager"] });
    if (!auth.ok) return auth.response;
    clinicId = auth.ctx.clinicId;
  }

  try {
    const db = createServiceRoleClient();
    const result = await drainNotificationJobs(db, { clinicId });
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    console.error("[POST /api/jobs/notifications] error:", err);
    return NextResponse.json(
      { ok: false, code: "INTERNAL_ERROR", message: "Outbox drain failed." },
      { status: 500 }
    );
  }
}
