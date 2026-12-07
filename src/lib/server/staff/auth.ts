import "server-only";
import { NextResponse } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createStaffSessionClient } from "@/lib/server/supabase/server";
import { getDefaultClinicContext } from "@/lib/server/booking/management";

export type StaffRole = "admin" | "manager" | "staff";
export type AuthAssuranceLevel = "aal1" | "aal2";

export interface StaffContext {
  userId: string;
  email: string;
  aal: AuthAssuranceLevel;
  clinicId: string;
  locationId: string;
  clinicName: string;
  timezone: string;
  role: StaffRole;
  membershipId: string;
}

export function canManageClinicSettings(role: StaffRole): boolean {
  return role === "admin" || role === "manager";
}

export function canManageInvitations(
  role: StaffRole,
  aal: AuthAssuranceLevel
): boolean {
  return role === "admin" && aal === "aal2";
}

export function canViewAuditHistory(role: StaffRole): boolean {
  return role === "admin";
}

export function staffJson<T>(body: T, status = 200): NextResponse<T> {
  return NextResponse.json(body, {
    status,
    headers: {
      "Cache-Control": "no-store, no-cache, must-revalidate, private",
    },
  });
}

/**
 * Resolves the authenticated staff member's active clinic membership and MFA level.
 * Immediately returns null if unauthenticated or if membership was revoked.
 */
export async function getStaffSessionContext(): Promise<{
  ctx: StaffContext;
  staffDb: SupabaseClient;
} | null> {
  const staffDb = await createStaffSessionClient();
  const {
    data: { user },
    error: userErr,
  } = await staffDb.auth.getUser();

  if (userErr || !user) {
    return null;
  }

  const clinicCtx = await getDefaultClinicContext(staffDb);
  if (!clinicCtx) {
    return null;
  }

  const { data: membership, error: memErr } = await staffDb
    .from("staff_memberships")
    .select("id, role, status")
    .eq("clinic_id", clinicCtx.clinicId)
    .eq("user_id", user.id)
    .eq("status", "active")
    .maybeSingle();

  if (memErr || !membership) {
    return null;
  }

  let aal: AuthAssuranceLevel = "aal1";
  try {
    const { data: aalData } =
      await staffDb.auth.mfa.getAuthenticatorAssuranceLevel();
    if (aalData?.currentLevel === "aal2") {
      aal = "aal2";
    }
  } catch {
    aal = "aal1";
  }

  return {
    staffDb,
    ctx: {
      userId: user.id,
      email: user.email ?? "",
      aal,
      clinicId: clinicCtx.clinicId,
      locationId: clinicCtx.locationId,
      clinicName: clinicCtx.name,
      timezone: clinicCtx.timezone,
      role: membership.role as StaffRole,
      membershipId: membership.id as string,
    },
  };
}

export async function requireStaffApiContext(options?: {
  roles?: StaffRole[];
  requireMfa?: boolean;
}): Promise<
  | { ok: true; ctx: StaffContext; staffDb: SupabaseClient }
  | { ok: false; response: NextResponse }
> {
  const session = await getStaffSessionContext();
  if (!session) {
    return {
      ok: false,
      response: staffJson(
        {
          ok: false,
          code: "UNAUTHORIZED",
          message: "Active staff session is required.",
        },
        401
      ),
    };
  }

  const { ctx, staffDb } = session;

  if (options?.roles && !options.roles.includes(ctx.role)) {
    return {
      ok: false,
      response: staffJson(
        {
          ok: false,
          code: "FORBIDDEN",
          message: "Your role does not permit this operation.",
        },
        403
      ),
    };
  }

  if (options?.requireMfa && ctx.aal !== "aal2") {
    return {
      ok: false,
      response: staffJson(
        {
          ok: false,
          code: "MFA_REQUIRED",
          message:
            "Multi-factor authentication (aal2) is required for this admin action.",
        },
        403
      ),
    };
  }

  return { ok: true, ctx, staffDb };
}
