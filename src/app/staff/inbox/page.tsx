import { redirect } from "next/navigation";
import StaffInboxClient from "@/components/staff/StaffInboxClient";
import { canManageClinicSettings, getStaffSessionContext } from "@/lib/server/staff/auth";
import { getStaffInboxData } from "@/lib/server/staff/portal-data";

export default async function StaffInboxPage() {
  const session = await getStaffSessionContext();
  if (!session) redirect("/staff/login");

  const data = await getStaffInboxData(session.staffDb, session.ctx.clinicId);

  return (
    <StaffInboxClient
      cases={data.cases}
      waitlist={data.waitlist}
      failedNotifications={data.failedNotifications}
      conversations={data.conversations}
      timezone={session.ctx.timezone}
      canDrainOutbox={canManageClinicSettings(session.ctx.role)}
    />
  );
}
