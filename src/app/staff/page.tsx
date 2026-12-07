import { redirect } from "next/navigation";
import StaffOverviewClient from "@/components/staff/StaffOverviewClient";
import { getStaffSessionContext } from "@/lib/server/staff/auth";
import { getStaffDashboardData } from "@/lib/server/staff/portal-data";

export default async function StaffDashboardPage() {
  const session = await getStaffSessionContext();
  if (!session) redirect("/staff/login");

  const { ctx, staffDb } = session;
  const data = await getStaffDashboardData(staffDb, ctx.clinicId, ctx.timezone);

  return (
    <StaffOverviewClient
      timezone={ctx.timezone}
      appointments={data.appointments}
      recentAppointments={data.recentAppointments}
      exceptions={data.exceptions}
      dailyVolume={data.dailyVolume}
      serviceBreakdown={data.serviceBreakdown}
      providerBreakdown={data.providerBreakdown}
      sourceBreakdown={data.sourceBreakdown}
      metrics={data.metrics}
    />
  );
}
