import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createServiceRoleClient } from "@/lib/server/supabase/server";
import {
  getDefaultClinicContext,
  verifyAndLoadManagedAppointment,
} from "@/lib/server/booking/management";
import { BookingService } from "@/lib/server/booking/service";
import { dispatchBookingSideEffects } from "@/lib/server/booking/side-effects";

const NO_STORE_HEADERS = { "Cache-Control": "no-store, private" };

const CancelBodySchema = z.object({
  token: z.string().trim().optional(),
  referenceCode: z.string().trim().optional(),
  contact: z.string().trim().optional(),
  expectedVersion: z.number().int().positive(),
  reason: z.string().trim().max(300).default("Patient cancelled online"),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => null);
    const parsed = CancelBodySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, code: "VALIDATION_ERROR", message: "Invalid cancellation request." },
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

    const bookingService = new BookingService(db);
    const res = await bookingService.cancelAppointment({
      clinicId: ctx.clinicId,
      appointmentId: verified.data.appointmentId,
      expectedVersion: parsed.data.expectedVersion,
      actorType: "patient",
      reason: parsed.data.reason,
    });

    if (!res.ok) {
      const status = res.code === "VERSION_CONFLICT" ? 409 : 400;
      return NextResponse.json(
        { ok: false, code: res.code, message: res.message },
        { status, headers: NO_STORE_HEADERS }
      );
    }

    await dispatchBookingSideEffects(db, {
      clinicId: ctx.clinicId,
      appointmentId: res.data.appointmentId,
      referenceCode: res.data.referenceCode,
      alertTitle: "Patient Cancelled Appointment",
      alertSummary: `Appointment ${res.data.referenceCode} cancelled online.`,
      dedupeKey: `cancel:${res.data.appointmentId}:v${res.data.version}`,
    });

    return NextResponse.json(
      { ok: true, appointment: res.data },
      { headers: NO_STORE_HEADERS }
    );
  } catch (err) {
    console.error("[POST /api/booking/manage/cancel]", err instanceof Error ? err.message : err);
    return NextResponse.json(
      { ok: false, code: "SERVICE_UNAVAILABLE", message: "Unable to cancel right now." },
      { status: 503, headers: NO_STORE_HEADERS }
    );
  }
}
