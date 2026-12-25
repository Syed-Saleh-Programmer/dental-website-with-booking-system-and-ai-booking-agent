import { NextRequest } from "next/server";
import { z } from "zod";
import { requireStaffApiContext, staffJson } from "@/lib/server/staff/auth";
import { createServiceRoleClient } from "@/lib/server/supabase/server";

const SettingsPatchSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("clinic"),
    onlineBookingEnabled: z.boolean().optional(),
    aiSupportEnabled: z.boolean().optional(),
    reviewHoldHours: z.number().int().min(1).max(168).optional(),
    reviewCutoffMinutes: z.number().int().min(15).max(2880).optional(),
    calendarProvider: z.enum(["google", "none"]).optional(),
    emailProvider: z.enum(["gmail", "resend"]).optional(),
    frontDeskAlertEmail: z.string().trim().email().or(z.literal("")).optional(),
    frontDeskAlertPhone: z.string().trim().max(30).optional(),
    smsAlertsEnabled: z.boolean().optional(),
    smsRemindersEnabled: z.boolean().optional(),
  }),
  z.object({
    action: z.literal("service"),
    serviceId: z.string().uuid(),
    bookingMode: z.enum(["auto_confirm", "staff_review"]),
    durationMinutes: z.number().int().min(10).max(480),
    bufferMinutes: z.number().int().min(0).max(120),
    minNoticeMinutes: z.number().int().min(0).max(43200),
    isActive: z.boolean(),
  }),
  z.object({
    action: z.literal("exception"),
    kind: z.enum(["closure", "block", "extended_hours"]),
    startsAt: z.string().datetime({ offset: true }),
    endsAt: z.string().datetime({ offset: true }),
    reason: z.string().trim().max(300).default(""),
    providerId: z.string().uuid().nullable().optional(),
    resourceId: z.string().uuid().nullable().optional(),
  }),
]);

export async function PATCH(request: NextRequest) {
  const auth = await requireStaffApiContext({ roles: ["admin", "manager"] });
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json().catch(() => null);
    const parsed = SettingsPatchSchema.safeParse(body);
    if (!parsed.success) {
      return staffJson(
        {
          ok: false,
          code: "VALIDATION_ERROR",
          message: parsed.error.issues[0]?.message ?? "Invalid settings update.",
        },
        400
      );
    }

    const input = parsed.data;

    if (input.action === "clinic") {
      const updates: Record<string, unknown> = {};
      if (input.onlineBookingEnabled !== undefined) {
        updates.online_booking_enabled = input.onlineBookingEnabled;
      }
      if (input.aiSupportEnabled !== undefined) {
        updates.ai_support_enabled = input.aiSupportEnabled;
      }
      if (input.reviewHoldHours !== undefined) {
        updates.review_hold_hours = input.reviewHoldHours;
      }
      if (input.reviewCutoffMinutes !== undefined) {
        updates.review_cutoff_minutes = input.reviewCutoffMinutes;
      }
      if (input.calendarProvider !== undefined) {
        updates.calendar_provider = input.calendarProvider;
      }
      if (input.emailProvider !== undefined) {
        updates.email_provider = input.emailProvider;
      }
      if (input.frontDeskAlertEmail !== undefined) {
        updates.front_desk_alert_email = input.frontDeskAlertEmail || null;
      }
      if (input.frontDeskAlertPhone !== undefined) {
        updates.front_desk_alert_phone = input.frontDeskAlertPhone || null;
      }
      if (input.smsAlertsEnabled !== undefined) {
        updates.sms_alerts_enabled = input.smsAlertsEnabled;
      }
      if (input.smsRemindersEnabled !== undefined) {
        updates.sms_reminders_enabled = input.smsRemindersEnabled;
      }

      const { error } = await auth.staffDb
        .from("clinics")
        .update(updates)
        .eq("id", auth.ctx.clinicId);
      if (error) throw error;

      return staffJson({ ok: true });
    }

    if (input.action === "service") {
      const { error } = await auth.staffDb
        .from("services")
        .update({
          booking_mode: input.bookingMode,
          duration_minutes: input.durationMinutes,
          buffer_minutes: input.bufferMinutes,
          min_notice_minutes: input.minNoticeMinutes,
          is_active: input.isActive,
        })
        .eq("clinic_id", auth.ctx.clinicId)
        .eq("id", input.serviceId);
      if (error) throw error;

      return staffJson({ ok: true });
    }

    if (new Date(input.endsAt) <= new Date(input.startsAt)) {
      return staffJson(
        {
          ok: false,
          code: "VALIDATION_ERROR",
          message: "End time must be after start time.",
        },
        400
      );
    }

    const serviceDb = createServiceRoleClient();
    const { data, error } = await serviceDb.rpc(
      "create_availability_exception_and_flag",
      {
        p_clinic_id: auth.ctx.clinicId,
        p_location_id: auth.ctx.locationId,
        p_kind: input.kind,
        p_starts_at: input.startsAt,
        p_ends_at: input.endsAt,
        p_reason: input.reason,
        p_provider_id: input.providerId ?? null,
        p_resource_id: input.resourceId ?? null,
        p_actor_user_id: auth.ctx.userId,
      }
    );

    if (error) throw error;
    return staffJson({ ok: true, result: data });
  } catch (err) {
    console.error("[PATCH /api/staff/settings] error:", err);
    return staffJson(
      { ok: false, code: "INTERNAL_ERROR", message: "Unable to save settings." },
      500
    );
  }
}
