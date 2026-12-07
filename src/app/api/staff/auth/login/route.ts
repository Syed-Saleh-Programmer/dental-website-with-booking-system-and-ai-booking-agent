import { NextRequest } from "next/server";
import { z } from "zod";
import { createStaffSessionClient } from "@/lib/server/supabase/server";
import { getDefaultClinicContext } from "@/lib/server/booking/management";
import { staffJson } from "@/lib/server/staff/auth";

const LoginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(6),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = LoginSchema.safeParse(body);
    if (!parsed.success) {
      return staffJson(
        {
          ok: false,
          code: "VALIDATION_ERROR",
          message: "Valid email and password are required.",
        },
        400
      );
    }

    const staffDb = await createStaffSessionClient();
    const { data, error } = await staffDb.auth.signInWithPassword({
      email: parsed.data.email.toLowerCase(),
      password: parsed.data.password,
    });

    if (error || !data.user) {
      return staffJson(
        {
          ok: false,
          code: "INVALID_CREDENTIALS",
          message: error?.message ?? "Invalid email or password.",
        },
        401
      );
    }

    const clinicCtx = await getDefaultClinicContext(staffDb);
    if (!clinicCtx) {
      await staffDb.auth.signOut();
      return staffJson(
        {
          ok: false,
          code: "FORBIDDEN",
          message: "No active clinic membership found for this account.",
        },
        403
      );
    }

    const { data: membership } = await staffDb
      .from("staff_memberships")
      .select("role, status")
      .eq("clinic_id", clinicCtx.clinicId)
      .eq("user_id", data.user.id)
      .eq("status", "active")
      .maybeSingle();

    if (!membership) {
      await staffDb.auth.signOut();
      return staffJson(
        {
          ok: false,
          code: "FORBIDDEN",
          message: "This account does not have an active clinic membership.",
        },
        403
      );
    }

    const { data: aalData } =
      await staffDb.auth.mfa.getAuthenticatorAssuranceLevel();

    return staffJson({
      ok: true,
      role: membership.role,
      aal: aalData?.currentLevel ?? "aal1",
      nextLevel: aalData?.nextLevel ?? "aal1",
    });
  } catch (err) {
    console.error("[POST /api/staff/auth/login] error:", err);
    return staffJson(
      { ok: false, code: "INTERNAL_ERROR", message: "Sign in failed." },
      500
    );
  }
}
