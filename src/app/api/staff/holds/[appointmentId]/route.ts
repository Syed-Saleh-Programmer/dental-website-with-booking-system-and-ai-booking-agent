import { randomUUID } from "node:crypto";
import { NextRequest } from "next/server";
import { z } from "zod";
import { BookingService } from "@/lib/server/booking/service";
import { dispatchBookingSideEffects } from "@/lib/server/booking/side-effects";
import { requireStaffApiContext, staffJson } from "@/lib/server/staff/auth";
import { createServiceRoleClient } from "@/lib/server/supabase/server";

const HoldDecisionSchema = z.object({
  decision: z.enum(["approve", "decline"]),
  reason: z.string().trim().max(500).default(""),
  idempotencyKey: z.string().min(8).max(128).optional(),
});

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ appointmentId: string }> }
) {
  const auth = await requireStaffApiContext();
  if (!auth.ok) return auth.response;

  const { appointmentId } = await params;

  try {
    const body = await request.json().catch(() => null);
    const parsed = HoldDecisionSchema.safeParse(body);
    if (!parsed.success) {
      return staffJson(
        {
          ok: false,
          code: "VALIDATION_ERROR",
          message: parsed.error.issues[0]?.message ?? "Invalid decision payload.",
        },
        400
      );
    }

    const db = createServiceRoleClient();
    const bookingService = new BookingService(db);

    const result =
      parsed.data.decision === "approve"
        ? await bookingService.approveHold({
            clinicId: auth.ctx.clinicId,
            appointmentId,
            actorUserId: auth.ctx.userId,
            idempotencyKey: parsed.data.idempotencyKey ?? `approve-${randomUUID()}`,
            decisionReason: parsed.data.reason,
          })
        : await bookingService.declineHold({
            clinicId: auth.ctx.clinicId,
            appointmentId,
            actorUserId: auth.ctx.userId,
            decisionReason: parsed.data.reason,
          });

    if (!result.ok) {
      const status =
        result.code === "HOLD_EXPIRED" || result.code === "IDEMPOTENCY_CONFLICT"
          ? 409
          : result.code === "NOT_FOUND"
            ? 404
            : 400;
      return staffJson(result, status);
    }

    await dispatchBookingSideEffects(db, {
      clinicId: auth.ctx.clinicId,
      appointmentId,
      referenceCode: result.data.referenceCode,
      dedupeKey: `hold:${appointmentId}:${parsed.data.decision}:v${result.data.version}`,
    });

    return staffJson({ ok: true, outcome: result.data });
  } catch (err) {
    console.error("[POST /api/staff/holds/[appointmentId]] error:", err);
    return staffJson(
      { ok: false, code: "INTERNAL_ERROR", message: "Unable to resolve hold." },
      500
    );
  }
}
