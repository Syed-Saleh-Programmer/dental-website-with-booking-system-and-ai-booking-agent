import { redirect } from "next/navigation";
import StaffSettingsClient from "@/components/staff/StaffSettingsClient";
import { getStaffSessionContext } from "@/lib/server/staff/auth";
import { getStaffSettingsData } from "@/lib/server/staff/portal-data";

export default async function StaffSettingsPage() {
  const session = await getStaffSessionContext();
  if (!session) redirect("/staff/login");

  const data = await getStaffSettingsData(session.staffDb, session.ctx);

  return (
    <StaffSettingsClient
      role={session.ctx.role}
      aal={session.ctx.aal}
      currentUserId={session.ctx.userId}
      timezone={session.ctx.timezone}
      clinic={data.clinic}
      services={data.services}
      providers={data.providers}
      exceptions={data.exceptions}
      memberships={data.memberships}
      invitations={data.invitations}
      auditEvents={data.auditEvents}
      integrations={data.integrations}
    />
  );
}
