import { redirect } from "next/navigation";
import StaffPatientsClient from "@/components/staff/StaffPatientsClient";
import { getStaffSessionContext } from "@/lib/server/staff/auth";
import { getStaffPatients } from "@/lib/server/staff/portal-data";

export default async function StaffPatientsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const session = await getStaffSessionContext();
  if (!session) redirect("/staff/login");

  const { q = "" } = await searchParams;
  const patients = await getStaffPatients(
    session.staffDb,
    session.ctx.clinicId,
    q
  );

  return <StaffPatientsClient patients={patients} initialQuery={q} />;
}
