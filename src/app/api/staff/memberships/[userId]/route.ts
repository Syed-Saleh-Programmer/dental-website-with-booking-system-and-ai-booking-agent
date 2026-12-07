import { NextRequest } from "next/server";
import { requireStaffApiContext, staffJson } from "@/lib/server/staff/auth";
import { createServiceRoleClient } from "@/lib/server/supabase/server";

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ userId: string }> }
) {
  const auth = await requireStaffApiContext({
    roles: ["admin"],
    requireMfa: true,
  });
  if (!auth.ok) return auth.response;

  const { userId } = await params;

  try {
    const serviceDb = createServiceRoleClient();
    const { data, error } = await serviceDb.rpc("revoke_staff_membership", {
      p_clinic_id: auth.ctx.clinicId,
      p_target_user_id: userId,
      p_actor_user_id: auth.ctx.userId,
      p_actor_aal: auth.ctx.aal,
    });
    if (error) throw error;

    const res = data as Record<string, unknown>;
    if (!res?.ok) {
      const status =
        res?.code === "FORBIDDEN"
          ? 403
          : res?.code === "LAST_ADMIN_PROTECTED"
            ? 409
            : 400;
      return staffJson(res, status);
    }

    return staffJson({ ok: true, result: res });
  } catch (err) {
    console.error("[DELETE /api/staff/memberships/[userId]] error:", err);
    return staffJson(
      { ok: false, code: "INTERNAL_ERROR", message: "Unable to revoke membership." },
      500
    );
  }
}
