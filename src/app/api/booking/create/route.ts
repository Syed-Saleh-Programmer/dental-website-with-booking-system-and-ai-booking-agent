import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createServiceRoleClient } from "@/lib/server/supabase/server";
import {
  getDefaultClinicContext,
  issueManagementToken,
} from "@/lib/server/booking/management";
import { BookingService } from "@/lib/server/booking/service";
import { dispatchBookingSideEffects } from "@/lib/server/booking/side-effects";
import { buildGoogleCalendarTemplateUrl } from "@/lib/server/calendar/ics";
import { normalizeEmail, normalizePhoneE164 } from "@/lib/server/booking/validation";

const NO_STORE_HEADERS = { "Cache-Control": "no-store, private" };

const PublicCreateBookingBodySchema = z
  .object({
    serviceKey: z.string().min(1).max(80),
    startsAt: z.string().datetime({ offset: true }),
    source: z.enum(["website", "chat"]).default("website"),
    idempotencyKey: z.string().min(8).max(128).optional(),
    providerId: z.string().uuid().nullable().optional(),
    patientNotes: z.string().trim().max(1000).default(""),
    patient: z.object({
      firstName: z.string().trim().min(1, "First name is required.").max(80),
      lastName: z.string().trim().min(1, "Last name is required.").max(80),
      email: z.string().trim().email("Enter a valid email address.").optional().or(z.literal("")),
      phone: z.string().trim().min(7, "Enter a valid phone number.").max(30).optional().or(z.literal("")),
      preferredLanguage: z.enum(["en", "es", "pt"]).default("en"),
    }),
  })
  .refine(
    (data) => Boolean(normalizeEmail(data.patient.email) || normalizePhoneE164(data.patient.phone)),
    {
      message: "Please provide at least a valid email address or phone number.",
      path: ["patient"],
    }
  );

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => null);
    const parsed = PublicCreateBookingBodySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          ok: false,
          code: "VALIDATION_ERROR",
          message: parsed.error.issues[0]?.message ?? "Please review your booking details.",
        },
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

    const bookingService = new BookingService(db);
    const services = await bookingService.listBookableServices(ctx.clinicId);
    const selectedService = services.find((s) => s.serviceKey === parsed.data.serviceKey);

    if (!selectedService) {
      return NextResponse.json(
        { ok: false, code: "SERVICE_NOT_FOUND", message: "Selected service is unavailable." },
        { status: 404, headers: NO_STORE_HEADERS }
      );
    }

    const result = await bookingService.createBookingOrRequest({
      clinicId: ctx.clinicId,
      locationId: ctx.locationId,
      serviceId: selectedService.id,
      startsAt: parsed.data.startsAt,
      source: parsed.data.source,
      idempotencyKey: parsed.data.idempotencyKey ?? `web-${randomUUID()}`,
      providerId: parsed.data.providerId ?? null,
      patientNotes: parsed.data.patientNotes,
      patient: parsed.data.patient,
    });

    if (!result.ok) {
      const status =
        result.code === "SLOT_CONFLICT" || result.code === "IDEMPOTENCY_CONFLICT"
          ? 409
          : result.code === "ONLINE_BOOKING_DISABLED"
            ? 503
            : 400;
      return NextResponse.json(
        { ok: false, code: result.code, message: result.message },
        { status, headers: NO_STORE_HEADERS }
      );
    }

    const managementToken = await issueManagementToken(
      db,
      ctx.clinicId,
      result.data.appointmentId,
      result.data.endsAt,
      normalizeEmail(parsed.data.patient.email) ? "email" : "sms"
    );

    await dispatchBookingSideEffects(db, {
      clinicId: ctx.clinicId,
      appointmentId: result.data.appointmentId,
      referenceCode: result.data.referenceCode,
      startsAt: result.data.startsAt,
      timezone: result.data.timezone,
      alertTitle:
        result.data.status === "confirmed"
          ? `New Online Booking: ${selectedService.name}`
          : `New Consult Hold Request: ${selectedService.name}`,
      alertSummary: `Booked via ${parsed.data.source} (${result.data.status}).`,
      dedupeKey: `create:${result.data.appointmentId}`,
    });

    const icsDownloadUrl = `/api/booking/ics?token=${encodeURIComponent(
      managementToken
    )}`;
    const googleCalendarUrl = buildGoogleCalendarTemplateUrl({
      title: `Dental Visit: ${selectedService.name} (${result.data.referenceCode})`,
      startsAt: result.data.startsAt,
      endsAt: result.data.endsAt,
      location: "5859 Uplander Way, Culver City, CA 90230",
      details: `Reference: ${result.data.referenceCode}`,
    });

    return NextResponse.json(
      {
        ok: true,
        booking: {
          referenceCode: result.data.referenceCode,
          status: result.data.status,
          bookingMode: result.data.bookingMode,
          serviceName: selectedService.name,
          startsAt: result.data.startsAt,
          endsAt: result.data.endsAt,
          timezone: result.data.timezone,
          holdExpiresAt: result.data.holdExpiresAt,
          managementToken,
          icsDownloadUrl,
          googleCalendarUrl,
        },
      },
      { status: 201, headers: NO_STORE_HEADERS }
    );
  } catch (err) {
    console.error("[POST /api/booking/create]", err instanceof Error ? err.message : err);
    return NextResponse.json(
      { ok: false, code: "SERVICE_UNAVAILABLE", message: "Unable to complete booking right now." },
      { status: 503, headers: NO_STORE_HEADERS }
    );
  }
}
