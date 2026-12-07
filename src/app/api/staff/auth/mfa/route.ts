import { NextRequest } from "next/server";
import { z } from "zod";
import { requireStaffApiContext, staffJson } from "@/lib/server/staff/auth";

const MfaActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("enroll"),
    friendlyName: z.string().trim().min(1).max(60).optional(),
  }),
  z.object({
    action: z.literal("verify"),
    factorId: z.string().trim().min(1),
    code: z.string().trim().regex(/^\d{6}$/, "Enter a 6-digit authenticator code."),
  }),
]);

export async function GET() {
  const auth = await requireStaffApiContext();
  if (!auth.ok) return auth.response;

  const [factorsRes, aalRes] = await Promise.all([
    auth.staffDb.auth.mfa.listFactors(),
    auth.staffDb.auth.mfa.getAuthenticatorAssuranceLevel(),
  ]);

  return staffJson({
    ok: true,
    aal: aalRes.data?.currentLevel ?? auth.ctx.aal,
    nextLevel: aalRes.data?.nextLevel ?? "aal1",
    totpFactors: (factorsRes.data?.totp ?? []).map((f) => ({
      id: f.id,
      friendlyName: f.friendly_name ?? "Authenticator",
      status: f.status,
    })),
  });
}

export async function POST(request: NextRequest) {
  const auth = await requireStaffApiContext();
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json();
    const parsed = MfaActionSchema.safeParse(body);
    if (!parsed.success) {
      return staffJson(
        {
          ok: false,
          code: "VALIDATION_ERROR",
          message: parsed.error.issues[0]?.message ?? "Invalid MFA request.",
        },
        400
      );
    }

    if (parsed.data.action === "enroll") {
      const { data, error } = await auth.staffDb.auth.mfa.enroll({
        factorType: "totp",
        friendlyName: parsed.data.friendlyName ?? "Clinic Portal Authenticator",
      });
      if (error || !data) {
        return staffJson(
          {
            ok: false,
            code: "MFA_ENROLL_FAILED",
            message: error?.message ?? "Unable to enroll authenticator.",
          },
          400
        );
      }
      return staffJson({
        ok: true,
        factorId: data.id,
        qrCode: data.totp.qr_code,
        secret: data.totp.secret,
        uri: data.totp.uri,
      });
    }

    const { error } = await auth.staffDb.auth.mfa.challengeAndVerify({
      factorId: parsed.data.factorId,
      code: parsed.data.code,
    });
    if (error) {
      return staffJson(
        {
          ok: false,
          code: "MFA_VERIFY_FAILED",
          message: error.message,
        },
        400
      );
    }

    return staffJson({ ok: true, aal: "aal2" });
  } catch (err) {
    console.error("[POST /api/staff/auth/mfa] error:", err);
    return staffJson(
      { ok: false, code: "INTERNAL_ERROR", message: "MFA action failed." },
      500
    );
  }
}
