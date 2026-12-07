import { NextRequest } from "next/server";
import { z } from "zod";
import { requireStaffApiContext, staffJson } from "@/lib/server/staff/auth";

const InboxUpdateSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("support_case"),
    id: z.string().uuid(),
    status: z.enum(["open", "assigned", "resolved", "closed"]),
    assignToSelf: z.boolean().optional(),
    resolutionNotes: z.string().max(1000).optional(),
  }),
  z.object({
    kind: z.literal("waitlist"),
    id: z.string().uuid(),
    status: z.enum(["active", "offered", "booked", "expired", "cancelled"]),
    notes: z.string().max(1000).optional(),
  }),
]);

export async function PATCH(request: NextRequest) {
  const auth = await requireStaffApiContext();
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json().catch(() => null);
    const parsed = InboxUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return staffJson(
        {
          ok: false,
          code: "VALIDATION_ERROR",
          message: parsed.error.issues[0]?.message ?? "Invalid inbox update.",
        },
        400
      );
    }

    if (parsed.data.kind === "support_case") {
      const updatePayload: Record<string, unknown> = {
        status: parsed.data.status,
      };
      if (parsed.data.assignToSelf) {
        updatePayload.assigned_to_user_id = auth.ctx.userId;
      }
      if (parsed.data.resolutionNotes !== undefined) {
        updatePayload.resolution_notes = parsed.data.resolutionNotes;
      }
      if (parsed.data.status === "resolved" || parsed.data.status === "closed") {
        updatePayload.resolved_at = new Date().toISOString();
      }

      const { error } = await auth.staffDb
        .from("support_cases")
        .update(updatePayload)
        .eq("clinic_id", auth.ctx.clinicId)
        .eq("id", parsed.data.id);

      if (error) throw error;
      return staffJson({ ok: true });
    }

    const waitlistPayload: Record<string, unknown> = {
      status: parsed.data.status,
    };
    if (parsed.data.notes !== undefined) {
      waitlistPayload.notes = parsed.data.notes;
    }

    const { error } = await auth.staffDb
      .from("waitlist_entries")
      .update(waitlistPayload)
      .eq("clinic_id", auth.ctx.clinicId)
      .eq("id", parsed.data.id);

    if (error) throw error;
    return staffJson({ ok: true });
  } catch (err) {
    console.error("[PATCH /api/staff/inbox] error:", err);
    return staffJson(
      { ok: false, code: "INTERNAL_ERROR", message: "Unable to update item." },
      500
    );
  }
}
