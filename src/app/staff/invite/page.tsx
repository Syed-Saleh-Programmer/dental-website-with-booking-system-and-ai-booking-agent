import InviteAcceptClient from "@/components/staff/InviteAcceptClient";
import { createStaffSessionClient } from "@/lib/server/supabase/server";

export default async function StaffInvitePage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token = "" } = await searchParams;
  const staffDb = await createStaffSessionClient();
  const {
    data: { user },
  } = await staffDb.auth.getUser();

  return (
    <InviteAcceptClient
      token={token}
      signedInEmail={user?.email ?? null}
    />
  );
}
