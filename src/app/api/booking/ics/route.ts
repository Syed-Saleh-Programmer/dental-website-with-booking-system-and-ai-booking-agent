import { NextRequest, NextResponse } from "next/server";
import { createServiceRoleClient } from "@/lib/server/supabase/server";
import {
  getDefaultClinicContext,
  verifyAndLoadManagedAppointment,
} from "@/lib/server/booking/management";
import { buildIcsCalendar } from "@/lib/server/calendar/ics";

export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get("token")?.trim();
  const ref = request.nextUrl.searchParams.get("ref")?.trim();
  const contact = request.nextUrl.searchParams.get("contact")?.trim();

  if (!token && !(ref && contact)) {
    return NextResponse.json(
      { ok: false, code: "UNAUTHORIZED", message: "Missing booking token." },
      { status: 400 }
    );
  }

  try {
    const db = createServiceRoleClient();
    const ctx = await getDefaultClinicContext(db);
    if (!ctx) {
      return NextResponse.json(
        { ok: false, code: "CLINIC_NOT_FOUND" },
        { status: 404 }
      );
    }

    const verified = await verifyAndLoadManagedAppointment(db, {
      clinicId: ctx.clinicId,
      token: token || undefined,
      referenceCode: ref || undefined,
      contact: contact || undefined,
    });

    if (!verified.ok) {
      return NextResponse.json(
        { ok: false, code: verified.code, message: verified.message },
        { status: verified.status }
      );
    }

    const { data: appt } = await db
      .from("appointments")
      .select(
        "id, reference_code, status, starts_at, ends_at, version, services(name), clinics(name, address_line1, city, state, postal_code)"
      )
      .eq("clinic_id", ctx.clinicId)
      .eq("id", verified.data.appointmentId)
      .maybeSingle();

    if (!appt) {
      return NextResponse.json({ ok: false, code: "NOT_FOUND" }, { status: 404 });
    }

    const clinicMeta = appt.clinics as unknown as {
      name?: string;
      address_line1?: string;
      city?: string;
      state?: string;
      postal_code?: string;
    } | null;
    const clinicName = clinicMeta?.name ?? "Culver City Family Dental Center";
    const address = clinicMeta
      ? `${clinicMeta.address_line1 ?? ""}, ${clinicMeta.city ?? ""}, ${clinicMeta.state ?? ""} ${clinicMeta.postal_code ?? ""}`.trim()
      : "5859 Uplander Way, Culver City, CA 90230";
    const serviceName =
      (appt.services as unknown as { name?: string } | null)?.name ?? "Dental Visit";

    const isCancelled = appt.status === "cancelled" || appt.status === "declined";
    const ics = buildIcsCalendar({
      calendarName: clinicName,
      method: isCancelled ? "CANCEL" : "REQUEST",
      events: [
        {
          uid: `${appt.id}@drcrisferrari.com`,
          summary: `${clinicName}: ${serviceName}`,
          description: `Reference: ${appt.reference_code}`,
          location: address,
          startsAt: appt.starts_at,
          endsAt: appt.ends_at,
          status: isCancelled
            ? "CANCELLED"
            : appt.status === "requested"
              ? "TENTATIVE"
              : "CONFIRMED",
          sequence: appt.version,
        },
      ],
    });

    return new NextResponse(ics, {
      status: 200,
      headers: {
        "Content-Type": "text/calendar; charset=utf-8",
        "Content-Disposition": `attachment; filename="appointment-${appt.reference_code}.ics"`,
        "Cache-Control": "no-store, private",
      },
    });
  } catch (err) {
    console.error("[GET /api/booking/ics] error:", err);
    return NextResponse.json(
      { ok: false, code: "INTERNAL_ERROR" },
      { status: 500 }
    );
  }
}
