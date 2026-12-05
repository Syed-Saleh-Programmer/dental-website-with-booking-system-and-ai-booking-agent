import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createServiceRoleClient } from "@/lib/server/supabase/server";
import {
  getDefaultClinicContext,
  verifyAndLoadManagedAppointment,
} from "@/lib/server/booking/management";

const NO_STORE_HEADERS = { "Cache-Control": "no-store, private" };

const LookupSchema = z.object({
  token: z.string().trim().optional(),
  referenceCode: z.string().trim().optional(),
  contact: z.string().trim().optional(),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => null);
    const parsed = LookupSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, code: "VALIDATION_ERROR", message: "Invalid lookup payload." },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const db = createServiceRoleClient();
    const ctx = await getDefaultClinicContext(db);
    if (!ctx) {
      return NextResponse.json(
        { ok: false, code: "CLINIC_NOT_FOUND", message: "Clinic configuration not found." },
        { status: 404, headers: NO_STORE_HEADERS }
      );
    }

    const verified = await verifyAndLoadManagedAppointment(db, {
      clinicId: ctx.clinicId,
      token: parsed.data.token,
      referenceCode: parsed.data.referenceCode,
      contact: parsed.data.contact,
    });

    if (!verified.ok) {
      return NextResponse.json(
        { ok: false, code: verified.code, message: verified.message },
        { status: verified.status, headers: NO_STORE_HEADERS }
      );
    }

    const appt = verified.data;
    const isModifiable = appt.status === "confirmed" || appt.status === "requested";

    return NextResponse.json(
      {
        ok: true,
        appointment: {
          referenceCode: appt.referenceCode,
          status: appt.status,
          startsAt: appt.startsAt,
          endsAt: appt.endsAt,
          timezone: appt.timezone,
          version: appt.version,
          serviceKey: appt.serviceKey,
          serviceName: appt.serviceName,
          bookingMode: appt.bookingMode,
          providerName: appt.providerName,
          holdExpiresAt: appt.holdExpiresAt,
          holdStatus: appt.holdStatus,
          followUpRequired: appt.followUpRequired,
          canReschedule: isModifiable,
          canCancel: isModifiable,
        },
      },
      { headers: NO_STORE_HEADERS }
    );
  } catch (err) {
    console.error("[POST /api/booking/manage/lookup]", err instanceof Error ? err.message : err);
    return NextResponse.json(
      { ok: false, code: "SERVICE_UNAVAILABLE", message: "Unable to look up appointment right now." },
      { status: 503, headers: NO_STORE_HEADERS }
    );
  }
}
