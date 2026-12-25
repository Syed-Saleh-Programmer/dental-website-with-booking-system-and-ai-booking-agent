import { randomUUID } from "node:crypto";
import { NextRequest } from "next/server";
import { z } from "zod";
import { BookingService } from "@/lib/server/booking/service";
import { dispatchBookingSideEffects } from "@/lib/server/booking/side-effects";
import { requireStaffApiContext, staffJson } from "@/lib/server/staff/auth";
import { getStaffAppointmentDetail } from "@/lib/server/staff/portal-data";
import { createServiceRoleClient } from "@/lib/server/supabase/server";

const PatchAppointmentSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("reschedule"),
    expectedVersion: z.number().int().positive(),
    newStartsAt: z.string().datetime({ offset: true }),
    newProviderId: z.string().uuid().nullable().optional(),
    newChairId: z.string().uuid().nullable().optional(),
    reason: z.string().trim().max(500).default(""),
  }),
  z.object({
    action: z.literal("cancel"),
    expectedVersion: z.number().int().positive(),
    reason: z.string().trim().max(500).default(""),
  }),
  z.object({
    action: z.literal("status"),
    expectedVersion: z.number().int().positive(),
    nextStatus: z.enum(["arrived", "completed", "no_show"]),
    reason: z.string().trim().max(500).default(""),
  }),
  z.object({
    action: z.literal("notes"),
    staffNotes: z.string().max(2000),
  }),
]);

const ALLOWED_STATUS_TRANSITIONS: Record<string, string[]> = {
  confirmed: ["arrived", "no_show"],
  arrived: ["completed", "no_show"],
};

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireStaffApiContext();
  if (!auth.ok) return auth.response;

  const { id } = await params;
  const detail = await getStaffAppointmentDetail(auth.staffDb, auth.ctx.clinicId, id);
  if (!detail) {
    return staffJson(
      { ok: false, code: "NOT_FOUND", message: "Appointment not found." },
      404
    );
  }
  return staffJson({ ok: true, ...detail });
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireStaffApiContext();
  if (!auth.ok) return auth.response;

  const { id } = await params;

  try {
    const body = await request.json().catch(() => null);
    const parsed = PatchAppointmentSchema.safeParse(body);
    if (!parsed.success) {
      return staffJson(
        {
          ok: false,
          code: "VALIDATION_ERROR",
          message: parsed.error.issues[0]?.message ?? "Invalid appointment update.",
        },
        400
      );
    }

    const input = parsed.data;

    if (input.action === "notes") {
      const { error } = await auth.staffDb
        .from("appointments")
        .update({ staff_notes: input.staffNotes })
        .eq("clinic_id", auth.ctx.clinicId)
        .eq("id", id);

      if (error) throw error;
      return staffJson({ ok: true });
    }

    const db = createServiceRoleClient();
    const bookingService = new BookingService(db);

    if (input.action === "reschedule") {
      const result = await bookingService.rescheduleAppointment({
        clinicId: auth.ctx.clinicId,
        appointmentId: id,
        expectedVersion: input.expectedVersion,
        newStartsAt: input.newStartsAt,
        actorType: "staff",
        actorUserId: auth.ctx.userId,
        newProviderId: input.newProviderId ?? null,
        newChairId: input.newChairId ?? null,
        reason: input.reason,
        idempotencyKey: `staff-resched-${randomUUID()}`,
      });

      if (!result.ok) {
        const status =
          result.code === "SLOT_CONFLICT" || result.code === "VERSION_CONFLICT"
            ? 409
            : 400;
        return staffJson(result, status);
      }

      await dispatchBookingSideEffects(db, {
        clinicId: auth.ctx.clinicId,
        appointmentId: id,
        referenceCode: result.data.referenceCode,
        startsAt: result.data.startsAt,
        dedupeKey: `staff-reschedule:${id}:v${result.data.version}`,
      });
      return staffJson({ ok: true, appointment: result.data });
    }

    if (input.action === "cancel") {
      const result = await bookingService.cancelAppointment({
        clinicId: auth.ctx.clinicId,
        appointmentId: id,
        expectedVersion: input.expectedVersion,
        actorType: "staff",
        actorUserId: auth.ctx.userId,
        reason: input.reason,
      });

      if (!result.ok) {
        const status = result.code === "VERSION_CONFLICT" ? 409 : 400;
        return staffJson(result, status);
      }

      await dispatchBookingSideEffects(db, {
        clinicId: auth.ctx.clinicId,
        appointmentId: id,
        referenceCode: result.data.referenceCode,
        dedupeKey: `staff-cancel:${id}:v${result.data.version}`,
      });
      return staffJson({ ok: true, appointment: result.data });
    }

    // Status transition: confirmed -> arrived | no_show, arrived -> completed | no_show
    const { data: current } = await db
      .from("appointments")
      .select("id, status, version")
      .eq("clinic_id", auth.ctx.clinicId)
      .eq("id", id)
      .maybeSingle();

    if (!current) {
      return staffJson(
        { ok: false, code: "NOT_FOUND", message: "Appointment not found." },
        404
      );
    }

    if (current.version !== input.expectedVersion) {
      return staffJson(
        {
          ok: false,
          code: "VERSION_CONFLICT",
          message: "Appointment was updated by another request.",
        },
        409
      );
    }

    const allowed = ALLOWED_STATUS_TRANSITIONS[current.status] ?? [];
    if (!allowed.includes(input.nextStatus)) {
      return staffJson(
        {
          ok: false,
          code: "INVALID_STATE",
          message: `Cannot transition from ${current.status} to ${input.nextStatus}.`,
        },
        400
      );
    }

    const { error: updErr } = await db
      .from("appointments")
      .update({
        status: input.nextStatus,
        version: current.version + 1,
      })
      .eq("clinic_id", auth.ctx.clinicId)
      .eq("id", id)
      .eq("version", input.expectedVersion);

    if (updErr) throw updErr;

    await db.from("appointment_events").insert({
      clinic_id: auth.ctx.clinicId,
      appointment_id: id,
      event_type: `marked_${input.nextStatus}`,
      from_status: current.status,
      to_status: input.nextStatus,
      actor_type: "staff",
      actor_user_id: auth.ctx.userId,
      reason: input.reason,
    });

    return staffJson({
      ok: true,
      status: input.nextStatus,
      version: current.version + 1,
    });
  } catch (err) {
    console.error("[PATCH /api/staff/appointments/[id]] error:", err);
    return staffJson(
      { ok: false, code: "INTERNAL_ERROR", message: "Failed to update appointment." },
      500
    );
  }
}
