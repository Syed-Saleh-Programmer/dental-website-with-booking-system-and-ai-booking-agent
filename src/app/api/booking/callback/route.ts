import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createServiceRoleClient } from "@/lib/server/supabase/server";
import { getDefaultClinicContext } from "@/lib/server/booking/management";
import { normalizeEmail, normalizePhoneE164 } from "@/lib/server/booking/validation";

const NO_STORE_HEADERS = { "Cache-Control": "no-store, private" };

const CallbackSchema = z
  .object({
    firstName: z.string().trim().min(1, "First name is required.").max(80),
    lastName: z.string().trim().min(1, "Last name is required.").max(80),
    email: z.string().trim().email("Enter a valid email address.").optional().or(z.literal("")),
    phone: z.string().trim().min(7, "Enter a valid phone number.").max(30).optional().or(z.literal("")),
    serviceInterest: z.string().trim().max(80).default(""),
    message: z.string().trim().max(1500).default(""),
    urgency: z.enum(["normal", "urgent"]).default("normal"),
  })
  .refine(
    (data) => Boolean(normalizeEmail(data.email) || normalizePhoneE164(data.phone)),
    {
      message: "Please provide a valid email address or phone number.",
      path: ["email"],
    }
  );

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => null);
    const parsed = CallbackSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          ok: false,
          code: "VALIDATION_ERROR",
          message: parsed.error.issues[0]?.message ?? "Please review your contact details.",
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

    const { firstName, lastName, email, phone, serviceInterest, message, urgency } =
      parsed.data;

    const summaryPrefix = serviceInterest
      ? `Callback request (${serviceInterest})`
      : "General callback request";
    const summary = message ? `${summaryPrefix}: ${message}` : summaryPrefix;

    const { data, error } = await db
      .from("support_cases")
      .insert({
        clinic_id: ctx.clinicId,
        location_id: ctx.locationId,
        case_type: "callback",
        urgency,
        status: "open",
        contact_name: `${firstName} ${lastName}`.trim(),
        contact_email: normalizeEmail(email) ?? "",
        contact_phone: normalizePhoneE164(phone) ?? phone?.trim() ?? "",
        summary,
      })
      .select("id, created_at")
      .single();

    if (error) throw error;

    return NextResponse.json(
      {
        ok: true,
        caseId: data.id,
        receivedAt: data.created_at,
        message: "Callback request received. Our front desk will follow up during office hours.",
      },
      { status: 201, headers: NO_STORE_HEADERS }
    );
  } catch (err) {
    console.error("[POST /api/booking/callback]", err instanceof Error ? err.message : err);
    return NextResponse.json(
      { ok: false, code: "SERVICE_UNAVAILABLE", message: "Unable to submit your request right now." },
      { status: 503, headers: NO_STORE_HEADERS }
    );
  }
}
