import { createStaffSessionClient } from "@/lib/server/supabase/server";
import { staffJson } from "@/lib/server/staff/auth";

export async function POST() {
  try {
    const staffDb = await createStaffSessionClient();
    await staffDb.auth.signOut();
    return staffJson({ ok: true });
  } catch {
    return staffJson({ ok: true });
  }
}
