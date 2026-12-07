import { redirect } from "next/navigation";
import StaffAppointmentsClient from "@/components/staff/StaffAppointmentsClient";
import { getStaffSessionContext } from "@/lib/server/staff/auth";
import {
  getStaffCatalog,
  searchStaffAppointments,
} from "@/lib/server/staff/portal-data";

export default async function StaffAppointmentsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; new?: string }>;
}) {
  const session = await getStaffSessionContext();
  if (!session) redirect("/staff/login");

  const resolvedParams = await searchParams;
  const initialQuery = resolvedParams.q?.trim() ?? "";
  const initialOpenCreate = resolvedParams.new === "1";

  const { ctx, staffDb } = session;
  const [appointments, catalog] = await Promise.all([
    searchStaffAppointments(
      staffDb,
      ctx.clinicId,
      initialQuery ? { q: initialQuery } : {}
    ),
    getStaffCatalog(staffDb, ctx.clinicId),
  ]);

  return (
    <StaffAppointmentsClient
      key={`${initialQuery}:${initialOpenCreate ? "1" : "0"}`}
      initialAppointments={appointments}
      services={catalog.services}
      providers={catalog.providers}
      chairs={catalog.resources}
      timezone={ctx.timezone}
      initialQuery={initialQuery}
      initialOpenCreate={initialOpenCreate}
    />
  );
}
