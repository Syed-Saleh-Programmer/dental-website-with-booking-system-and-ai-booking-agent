import { NextRequest, NextResponse } from "next/server";
import { hashToken } from "@/lib/server/booking/validation";
import { buildIcsCalendar } from "@/lib/server/calendar/ics";
import { createServiceRoleClient } from "@/lib/server/supabase/server";

export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get("token")?.trim();
  if (!token) {
    return new NextResponse("Missing feed token.", { status: 401 });
  }

  try {
    const db = createServiceRoleClient();
    const tokenHash = hashToken(token);

    const { data: clinic } = await db
      .from("clinics")
      .select("id, name, address_line1, city, state, postal_code")
      .eq("ical_feed_token_hash", tokenHash)
      .maybeSingle();

    if (!clinic) {
      return new NextResponse("Invalid or revoked feed token.", { status: 401 });
    }

    const fromIso = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
    const toIso = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString();

    const { data: appointments } = await db
      .from("appointments")
      .select(
        "id, reference_code, status, starts_at, ends_at, version, services(name), providers(display_name)"
      )
      .eq("clinic_id", clinic.id)
      .in("status", ["requested", "confirmed", "arrived"])
      .gte("starts_at", fromIso)
      .lte("starts_at", toIso)
      .order("starts_at", { ascending: true })
      .limit(250);

    const address = `${clinic.address_line1}, ${clinic.city}, ${clinic.state} ${clinic.postal_code}`;

    const events = (appointments ?? []).map((appt) => {
      const svc = (appt.services as unknown as { name?: string } | null)?.name ?? "Visit";
      const prov =
        (appt.providers as unknown as { display_name?: string } | null)?.display_name ??
        "Clinic";
      const statusLabel = appt.status === "requested" ? "HOLD" : "CONFIRMED";
      return {
        uid: `${appt.id}@drcrisferrari.com`,
        summary: `[${statusLabel}] ${svc} (${appt.reference_code})`,
        description: `Provider: ${prov}\nReference: ${appt.reference_code}\nStatus: ${appt.status}`,
        location: address,
        startsAt: appt.starts_at,
        endsAt: appt.ends_at,
        status: (appt.status === "requested" ? "TENTATIVE" : "CONFIRMED") as
          | "TENTATIVE"
          | "CONFIRMED",
        sequence: appt.version,
      };
    });

    const ics = buildIcsCalendar({
      calendarName: `${clinic.name} Schedule`,
      method: "PUBLISH",
      events,
    });

    return new NextResponse(ics, {
      status: 200,
      headers: {
        "Content-Type": "text/calendar; charset=utf-8",
        "Cache-Control": "no-store, private",
      },
    });
  } catch (err) {
    console.error("[GET /api/calendar/feed.ics] error:", err);
    return new NextResponse("Feed error.", { status: 500 });
  }
}
