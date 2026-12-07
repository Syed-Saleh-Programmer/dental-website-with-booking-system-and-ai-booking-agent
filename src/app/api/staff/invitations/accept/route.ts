import { NextRequest } from "next/server";
import { z } from "zod";
import {
  createServiceRoleClient,
  createStaffSessionClient,
} from "@/lib/server/supabase/server";
import { hashToken } from "@/lib/server/booking/validation";
import { staffJson } from "@/lib/server/staff/auth";

const AcceptInviteSchema = z.object({
  token: z.string().trim().min(16),
  email: z.string().trim().email().optional(),
  password: z.string().min(6).optional(),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = AcceptInviteSchema.safeParse(body);
    if (!parsed.success) {
      return staffJson(
        {
          ok: false,
          code: "VALIDATION_ERROR",
          message: "Valid invitation token is required.",
        },
        400
      );
    }

    const staffDb = await createStaffSessionClient();

    if (parsed.data.email && parsed.data.password) {
      const { error: signInErr } = await staffDb.auth.signInWithPassword({
        email: parsed.data.email.toLowerCase(),
        password: parsed.data.password,
      });
      if (signInErr) {
        return staffJson(
          {
            ok: false,
            code: "INVALID_CREDENTIALS",
            message: signInErr.message,
          },
          401
        );
      }
    }

    const {
      data: { user },
      error: userErr,
    } = await staffDb.auth.getUser();

    if (userErr || !user) {
      return staffJson(
        {
          ok: false,
          code: "AUTH_REQUIRED",
          message: "Sign in with the invited email address to accept.",
        },
        401
      );
    }

    if (!user.email_confirmed_at) {
      return staffJson(
        {
          ok: false,
          code: "EMAIL_NOT_VERIFIED",
          message: "Your email address must be verified before accepting.",
        },
        403
      );
    }

    const tokenHash = hashToken(parsed.data.token);
    const serviceDb = createServiceRoleClient();
    const { data, error } = await serviceDb.rpc("accept_staff_invitation", {
      p_token_hash: tokenHash,
      p_user_id: user.id,
      p_user_email: user.email ?? "",
      p_email_verified: Boolean(user.email_confirmed_at),
    });

    if (error) {
      return staffJson(
        { ok: false, code: "INVITE_ACCEPT_FAILED", message: error.message },
        400
      );
    }

    const result = data as Record<string, unknown>;
    if (!result?.ok) {
      const status =
        result?.code === "EMAIL_MISMATCH"
          ? 403
          : result?.code === "INVITATION_EXPIRED"
            ? 410
            : 400;
      return staffJson(
        {
          ok: false,
          code: String(result?.code ?? "INVALID_TOKEN"),
          message: String(result?.message ?? "Unable to accept invitation."),
        },
        status
      );
    }

    return staffJson({
      ok: true,
      clinicId: result.clinic_id,
      membershipId: result.membership_id,
      role: result.role,
    });
  } catch (err) {
    console.error("[POST /api/staff/invitations/accept] error:", err);
    return staffJson(
      { ok: false, code: "INTERNAL_ERROR", message: "Unable to accept invite." },
      500
    );
  }
}
