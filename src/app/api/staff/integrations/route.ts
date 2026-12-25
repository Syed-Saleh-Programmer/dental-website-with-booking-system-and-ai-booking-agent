import { randomBytes } from "node:crypto";
import { NextRequest } from "next/server";
import { z } from "zod";
import { hashToken } from "@/lib/server/booking/validation";
import { requireStaffApiContext, staffJson } from "@/lib/server/staff/auth";
import { createServiceRoleClient } from "@/lib/server/supabase/server";

const ActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("rotate_ics_feed"),
  }),
  z.object({
    action: z.literal("disconnect"),
    connectionId: z.string().uuid(),
  }),
  z.object({
    action: z.literal("toggle_direction"),
    connectionId: z.string().uuid(),
    syncDirection: z.enum(["two_way", "outbound_only"]),
  }),
]);

export async function POST(request: NextRequest) {
  const auth = await requireStaffApiContext({ roles: ["admin", "manager"] });
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json().catch(() => null);
    const parsed = ActionSchema.safeParse(body);
    if (!parsed.success) {
      return staffJson(
        { ok: false, code: "VALIDATION_ERROR", message: "Invalid integration action." },
        400
      );
    }

    const db = createServiceRoleClient();
    const input = parsed.data;

    if (input.action === "rotate_ics_feed") {
      const rawToken = randomBytes(24).toString("base64url");
      const tokenHash = hashToken(rawToken);
      const { error } = await db
        .from("clinics")
        .update({ ical_feed_token_hash: tokenHash })
        .eq("id", auth.ctx.clinicId);
      if (error) throw error;

      return staffJson({ ok: true, feedToken: rawToken });
    }

    if (input.action === "disconnect") {
      await db
        .from("calendar_busy_blocks")
        .delete()
        .eq("clinic_id", auth.ctx.clinicId)
        .eq("connection_id", input.connectionId);

      const { error } = await db
        .from("integration_connections")
        .delete()
        .eq("clinic_id", auth.ctx.clinicId)
        .eq("id", input.connectionId);
      if (error) throw error;

      return staffJson({ ok: true });
    }

    const { error } = await db
      .from("integration_connections")
      .update({ sync_direction: input.syncDirection })
      .eq("clinic_id", auth.ctx.clinicId)
      .eq("id", input.connectionId);
    if (error) throw error;

    return staffJson({ ok: true });
  } catch (err) {
    console.error("[POST /api/staff/integrations] error:", err);
    return staffJson(
      { ok: false, code: "INTERNAL_ERROR", message: "Integration update failed." },
      500
    );
  }
}
