import { redirect } from "next/navigation";
import StaffLoginClient from "@/components/staff/StaffLoginClient";
import { getStaffSessionContext } from "@/lib/server/staff/auth";

export default async function StaffLoginPage() {
  const session = await getStaffSessionContext();
  if (session) {
    redirect("/staff");
  }
  return <StaffLoginClient />;
}
