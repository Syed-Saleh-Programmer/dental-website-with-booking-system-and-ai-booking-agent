import { randomUUID } from "node:crypto";
import { NextRequest } from "next/server";
import { z } from "zod";
import { BookingService } from "@/lib/server/booking/service";
import { dispatchBookingSideEffects } from "@/lib/server/booking/side-effects";
import { requireStaffApiContext, staffJson } from "@/lib/server/staff/auth";
import { searchStaffAppointments } from "@/lib/server/staff/portal-data";
import { createServiceRoleClient } from "@/lib/server/supabase/server";

const StaffCreateBookingSchema = z.object({
  serviceId: z.string().uuid(),
  startsAt: z.string().datetime({ offset: true }),
  source: z.enum(["staff_phone", "walk_in"]).default("staff_phone"),
  providerId: z.string().uuid().nullable().optional(),
  chairId: z.string().uuid().nullable().optional(),
  bypassNotice: z.boolean().default(true),
  patientNotes: z.string().trim().max(1000).default(""),
  patient: z.object({
    firstName: z.string().trim().min(1).max(80),
    lastName: z.string().trim().min(1).max(80),
    email: z.string().trim().email().optional().or(z.literal("")),
    phone: z.string().trim().min(7).max(30).optional().or(z.literal("")),
    preferredLanguage: z.enum(["en", "es", "pt"]).default("en"),
  }),
});

export async function GET(request: NextRequest) {
  const auth = await requireStaffApiContext();
  if (!auth.ok) return auth.response;

  const { searchParams } = request.nextUrl;
  try {
    const appointments = await searchStaffAppointments(
      auth.staffDb,
      auth.ctx.clinicId,
      {
        q: searchParams.get("q") ?? undefined,
        status: searchParams.get("status") ?? undefined,
        providerId: searchParams.get("providerId") ?? undefined,
        serviceId: searchParams.get("serviceId") ?? undefined,
        source: searchParams.get("source") ?? undefined,
      }
    );

    return staffJson({ ok: true, appointments });
  } catch (err) {
    console.error("[GET /api/staff/appointments] error:", err);
    return staffJson(
      { ok: false, code: "INTERNAL_ERROR", message: "Failed to load appointments." },
      500
    );
  }
}

export async function POST(request: NextRequest) {
  const auth = await requireStaffApiContext();
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json().catch(() => null);
    const parsed = StaffCreateBookingSchema.safeParse(body);
    if (!parsed.success) {
      return staffJson(
        {
          ok: false,
          code: "VALIDATION_ERROR",
          message: parsed.error.issues[0]?.message ?? "Invalid booking details.",
        },
        400
      );
    }

    const db = createServiceRoleClient();
    const bookingService = new BookingService(db);
    const result = await bookingService.createBookingOrRequest(
      {
        clinicId: auth.ctx.clinicId,
        locationId: auth.ctx.locationId,
        serviceId: parsed.data.serviceId,
        startsAt: parsed.data.startsAt,
        source: parsed.data.source,
        idempotencyKey: `staff-${randomUUID()}`,
        providerId: parsed.data.providerId ?? null,
        chairId: parsed.data.chairId ?? null,
        patientNotes: parsed.data.patientNotes,
        bypassNotice: parsed.data.bypassNotice,
        patient: parsed.data.patient,
      },
      auth.ctx.userId
    );

    if (!result.ok) {
      const status = result.code === "SLOT_CONFLICT" ? 409 : 400;
      return staffJson(result, status);
    }

    await dispatchBookingSideEffects(db, {
      clinicId: auth.ctx.clinicId,
      appointmentId: result.data.appointmentId,
      referenceCode: result.data.referenceCode,
      startsAt: result.data.startsAt,
      timezone: result.data.timezone,
      dedupeKey: `staff-create:${result.data.appointmentId}`,
    });

    return staffJson({ ok: true, booking: result.data }, 201);
  } catch (err) {
    console.error("[POST /api/staff/appointments] error:", err);
    return staffJson(
      { ok: false, code: "INTERNAL_ERROR", message: "Unable to create booking." },
      500
    );
  }
}
