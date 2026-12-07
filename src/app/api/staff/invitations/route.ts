import { randomBytes } from "node:crypto";
import { NextRequest } from "next/server";
import { z } from "zod";
import { hashToken } from "@/lib/server/booking/validation";
import {
  drainNotificationJobs,
  enqueueStaffInvitationEmail,
  isResendConfigured,
} from "@/lib/server/email/outbox";
import { requireStaffApiContext, staffJson } from "@/lib/server/staff/auth";
import { createServiceRoleClient } from "@/lib/server/supabase/server";

const InviteActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("create"),
    email: z.string().trim().email(),
    role: z.enum(["manager", "staff"]),
    expiresInHours: z.number().int().min(1).max(168).default(72),
  }),
  z.object({
    action: z.literal("resend"),
    invitationId: z.string().uuid(),
    expiresInHours: z.number().int().min(1).max(168).default(72),
  }),
  z.object({
    action: z.literal("revoke"),
    invitationId: z.string().uuid(),
  }),
]);

export async function POST(request: NextRequest) {
  const auth = await requireStaffApiContext({
    roles: ["admin"],
    requireMfa: true,
  });
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json().catch(() => null);
    const parsed = InviteActionSchema.safeParse(body);
    if (!parsed.success) {
      return staffJson(
        {
          ok: false,
          code: "VALIDATION_ERROR",
          message: parsed.error.issues[0]?.message ?? "Invalid invitation request.",
        },
        400
      );
    }

    const input = parsed.data;
    const serviceDb = createServiceRoleClient();

    if (input.action === "revoke") {
      const { data, error } = await serviceDb.rpc("revoke_staff_invitation", {
        p_clinic_id: auth.ctx.clinicId,
        p_invitation_id: input.invitationId,
        p_actor_user_id: auth.ctx.userId,
        p_actor_aal: auth.ctx.aal,
      });
      if (error) throw error;
      const res = data as Record<string, unknown>;
      if (!res?.ok) {
        return staffJson(res, res?.code === "FORBIDDEN" ? 403 : 400);
      }
      return staffJson({ ok: true, result: res });
    }

    const rawToken = randomBytes(32).toString("base64url");
    const tokenHash = hashToken(rawToken);
    const expiresAt = new Date(
      Date.now() + input.expiresInHours * 60 * 60 * 1000
    ).toISOString();

    if (input.action === "create") {
      const { data, error } = await serviceDb.rpc("create_staff_invitation", {
        p_clinic_id: auth.ctx.clinicId,
        p_email: input.email,
        p_role: input.role,
        p_token_hash: tokenHash,
        p_expires_at: expiresAt,
        p_actor_user_id: auth.ctx.userId,
        p_actor_aal: auth.ctx.aal,
      });
      if (error) throw error;
      const res = data as Record<string, unknown>;
      if (!res?.ok) {
        return staffJson(
          res,
          res?.code === "FORBIDDEN"
            ? 403
            : res?.code === "INVITE_ALREADY_PENDING"
              ? 409
              : 400
        );
      }

      const invitationId = String(res.invitation_id);
      try {
        await enqueueStaffInvitationEmail(serviceDb, {
          clinicId: auth.ctx.clinicId,
          invitationId,
          email: String(res.email),
          role: String(res.role),
          rawToken,
          expiresAt: String(res.expires_at),
        });
        if (isResendConfigured()) {
          await drainNotificationJobs(serviceDb, { clinicId: auth.ctx.clinicId });
        }
      } catch (mailErr) {
        console.error("[create_staff_invitation] outbox queue error:", mailErr);
      }

      return staffJson(
        {
          ok: true,
          invitation: {
            id: invitationId,
            email: res.email,
            role: res.role,
            expiresAt: res.expires_at,
            invitePath: `/staff/invite?token=${encodeURIComponent(rawToken)}`,
          },
        },
        201
      );
    }

    // Resend
    const { data, error } = await serviceDb.rpc("resend_staff_invitation", {
      p_clinic_id: auth.ctx.clinicId,
      p_invitation_id: input.invitationId,
      p_new_token_hash: tokenHash,
      p_new_expires_at: expiresAt,
      p_actor_user_id: auth.ctx.userId,
      p_actor_aal: auth.ctx.aal,
    });
    if (error) throw error;
    const res = data as Record<string, unknown>;
    if (!res?.ok) {
      return staffJson(res, res?.code === "FORBIDDEN" ? 403 : 400);
    }

    try {
      await enqueueStaffInvitationEmail(serviceDb, {
        clinicId: auth.ctx.clinicId,
        invitationId: String(res.invitation_id),
        email: String(res.email),
        role: "staff",
        rawToken,
        expiresAt: String(res.expires_at),
      });
      if (isResendConfigured()) {
        await drainNotificationJobs(serviceDb, { clinicId: auth.ctx.clinicId });
      }
    } catch (mailErr) {
      console.error("[resend_staff_invitation] outbox queue error:", mailErr);
    }

    return staffJson({
      ok: true,
      invitation: {
        id: res.invitation_id,
        email: res.email,
        expiresAt: res.expires_at,
        invitePath: `/staff/invite?token=${encodeURIComponent(rawToken)}`,
      },
    });
  } catch (err) {
    console.error("[POST /api/staff/invitations] error:", err);
    return staffJson(
      { ok: false, code: "INTERNAL_ERROR", message: "Invitation operation failed." },
      500
    );
  }
}
