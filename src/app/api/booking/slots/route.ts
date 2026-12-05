import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createServiceRoleClient } from "@/lib/server/supabase/server";
import { getDefaultClinicContext } from "@/lib/server/booking/management";
import { BookingService } from "@/lib/server/booking/service";
import { addLocalDays, utcToLocalParts } from "@/lib/server/booking/timezone";

const NO_STORE_HEADERS = { "Cache-Control": "no-store, private" };

const QuerySchema = z.object({
  serviceKey: z.string().min(1).max(80),
  from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  providerId: z.string().uuid().optional(),
});

export async function GET(request: NextRequest) {
  try {
    const rawParams = {
      serviceKey: request.nextUrl.searchParams.get("serviceKey") ?? "",
      from: request.nextUrl.searchParams.get("from") ?? undefined,
      to: request.nextUrl.searchParams.get("to") ?? undefined,
      providerId: request.nextUrl.searchParams.get("providerId") || undefined,
    };

    const parsed = QuerySchema.safeParse(rawParams);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, code: "VALIDATION_ERROR", message: "Invalid availability query parameters." },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const db = createServiceRoleClient();
    const ctx = await getDefaultClinicContext(db);
    if (!ctx) {
      return NextResponse.json(
        { ok: false, code: "CLINIC_NOT_FOUND", message: "Clinic not found." },
        { status: 404, headers: NO_STORE_HEADERS }
      );
    }

    const todayLocal = utcToLocalParts(new Date(), ctx.timezone).localDate;
    const fromDate = parsed.data.from ?? todayLocal;
    const toDate = parsed.data.to ?? addLocalDays(fromDate, 13);

    const bookingService = new BookingService(db);
    const result = await bookingService.getAvailableSlots({
      clinicId: ctx.clinicId,
      locationId: ctx.locationId,
      serviceKey: parsed.data.serviceKey,
      fromDate,
      toDate,
      providerId: parsed.data.providerId ?? null,
    });

    if (!result.ok) {
      return NextResponse.json(
        { ok: false, code: result.code, message: result.message },
        { status: 404, headers: NO_STORE_HEADERS }
      );
    }

    return NextResponse.json(
      {
        ok: true,
        timezone: ctx.timezone,
        fromDate,
        toDate,
        slots: result.data.map((s) => ({
          startsAt: s.startsAt,
          endsAt: s.endsAt,
          localDate: s.localDate,
          localTimeLabel: s.localTimeLabel,
          bookingMode: s.bookingMode,
          estimatedHoldExpiresAt: s.estimatedHoldExpiresAt,
          availableProviderCount: s.providerIds.length,
        })),
      },
      { headers: NO_STORE_HEADERS }
    );
  } catch (err) {
    console.error("[GET /api/booking/slots]", err instanceof Error ? err.message : err);
    return NextResponse.json(
      { ok: false, code: "SERVICE_UNAVAILABLE", message: "Unable to check availability right now." },
      { status: 503, headers: NO_STORE_HEADERS }
    );
  }
}
