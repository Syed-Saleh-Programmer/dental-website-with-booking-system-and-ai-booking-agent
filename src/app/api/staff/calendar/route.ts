import { NextRequest } from "next/server";
import { pullCalendarBusyBlocks } from "@/lib/server/calendar/registry";
import { requireStaffApiContext, staffJson } from "@/lib/server/staff/auth";
import { createServiceRoleClient } from "@/lib/server/supabase/server";

export async function GET(request: NextRequest) {
  const auth = await requireStaffApiContext();
  if (!auth.ok) return auth.response;

  const fromParam = request.nextUrl.searchParams.get("from");
  const toParam = request.nextUrl.searchParams.get("to");

  const now = new Date();
  const fromIso = fromParam
    ? new Date(fromParam).toISOString()
    : new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000).toISOString();
  const toIso = toParam
    ? new Date(toParam).toISOString()
    : new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000).toISOString();

  const [apptsRes, excRes, busyRes] = await Promise.all([
    auth.staffDb
      .from("appointments")
      .select(
        "id, reference_code, status, source, starts_at, ends_at, provider_id, chair_id, patients(first_name, last_name), services(name), providers(display_name), resources(name)"
      )
      .eq("clinic_id", auth.ctx.clinicId)
      .gte("ends_at", fromIso)
      .lte("starts_at", toIso)
      .order("starts_at", { ascending: true }),
    auth.staffDb
      .from("availability_exceptions")
      .select("id, kind, starts_at, ends_at, reason, provider_id, resource_id")
      .eq("clinic_id", auth.ctx.clinicId)
      .gte("ends_at", fromIso)
      .lte("starts_at", toIso),
    auth.staffDb
      .from("calendar_busy_blocks")
      .select("id, provider_id, starts_at, ends_at, summary_label")
      .eq("clinic_id", auth.ctx.clinicId)
      .gte("ends_at", fromIso)
      .lte("starts_at", toIso),
  ]);

  return staffJson({
    ok: true,
    appointments: apptsRes.data ?? [],
    exceptions: excRes.data ?? [],
    busyBlocks: busyRes.data ?? [],
  });
}

export async function POST() {
  const auth = await requireStaffApiContext({ roles: ["admin", "manager"] });
  if (!auth.ok) return auth.response;

  try {
    const db = createServiceRoleClient();
    const result = await pullCalendarBusyBlocks(db, auth.ctx.clinicId);
    return staffJson({ ok: true, ...result });
  } catch (err) {
    console.error("[POST /api/staff/calendar] sync error:", err);
    return staffJson(
      { ok: false, code: "INTERNAL_ERROR", message: "Calendar sync failed." },
      500
    );
  }
}
