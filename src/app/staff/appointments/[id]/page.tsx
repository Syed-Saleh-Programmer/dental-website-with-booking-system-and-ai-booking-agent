import { notFound, redirect } from "next/navigation";
import StaffAppointmentDetailClient from "@/components/staff/StaffAppointmentDetailClient";
import { getStaffSessionContext } from "@/lib/server/staff/auth";
import { getStaffAppointmentDetail } from "@/lib/server/staff/portal-data";

export default async function StaffAppointmentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await getStaffSessionContext();
  if (!session) redirect("/staff/login");

  const { id } = await params;
  const detail = await getStaffAppointmentDetail(
    session.staffDb,
    session.ctx.clinicId,
    id
  );

  if (!detail) notFound();

  return (
    <StaffAppointmentDetailClient
      appointment={detail.appointment}
      events={detail.events}
      notifications={detail.notifications}
      timezone={session.ctx.timezone}
    />
  );
}
