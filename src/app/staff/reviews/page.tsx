import { redirect } from "next/navigation";
import StaffReviewsClient from "@/components/staff/StaffReviewsClient";
import { getStaffSessionContext } from "@/lib/server/staff/auth";
import { getStaffReviewQueue } from "@/lib/server/staff/portal-data";

export default async function StaffReviewsPage() {
  const session = await getStaffSessionContext();
  if (!session) redirect("/staff/login");

  const items = await getStaffReviewQueue(session.staffDb, session.ctx.clinicId);

  return (
    <StaffReviewsClient
      items={items}
      timezone={session.ctx.timezone}
      renderedAtIso={new Date().toISOString()}
    />
  );
}
