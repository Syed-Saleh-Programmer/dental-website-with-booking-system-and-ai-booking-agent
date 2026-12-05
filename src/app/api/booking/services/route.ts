import { NextResponse } from "next/server";
import { createServiceRoleClient } from "@/lib/server/supabase/server";
import { getDefaultClinicContext } from "@/lib/server/booking/management";
import { BookingService } from "@/lib/server/booking/service";

const NO_STORE_HEADERS = { "Cache-Control": "no-store, private" };

export async function GET() {
  try {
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

    const { data: providers, error: provErr } = await db
      .from("providers")
      .select("id, slug, display_name, credentials, specialty, languages")
      .eq("clinic_id", ctx.clinicId)
      .eq("location_id", ctx.locationId)
      .eq("is_active", true)
      .order("created_at", { ascending: true });

    if (provErr) throw provErr;

    return NextResponse.json(
      {
        ok: true,
        clinic: {
          id: ctx.clinicId,
          locationId: ctx.locationId,
          name: ctx.name,
          timezone: ctx.timezone,
          onlineBookingEnabled: ctx.onlineBookingEnabled,
          reviewHoldHours: ctx.reviewHoldHours,
          reviewCutoffMinutes: ctx.reviewCutoffMinutes,
        },
        services: services.map((s) => ({
          id: s.id,
          serviceKey: s.serviceKey,
          name: s.name,
          category: s.category,
          bookingMode: s.bookingMode,
          durationMinutes: s.durationMinutes,
          minNoticeMinutes: s.minNoticeMinutes,
          sanityServiceSlug: s.sanityServiceSlug,
        })),
        providers: (providers ?? []).map((p) => ({
          id: p.id,
          slug: p.slug,
          displayName: p.display_name,
          credentials: p.credentials,
          specialty: p.specialty,
          languages: p.languages,
        })),
      },
      { headers: NO_STORE_HEADERS }
    );
  } catch (err) {
    console.error("[GET /api/booking/services]", err instanceof Error ? err.message : err);
    return NextResponse.json(
      { ok: false, code: "SERVICE_UNAVAILABLE", message: "Unable to load booking catalog right now." },
      { status: 503, headers: NO_STORE_HEADERS }
    );
  }
}
