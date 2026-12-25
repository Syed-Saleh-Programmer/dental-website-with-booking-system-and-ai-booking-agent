import { redirect } from "next/navigation";
import StaffCalendarClient, {
  type CalendarAppointmentItem,
  type CalendarBusyBlockItem,
  type CalendarExceptionItem,
} from "@/components/staff/StaffCalendarClient";
import { getStaffSessionContext } from "@/lib/server/staff/auth";
import { getStaffCatalog } from "@/lib/server/staff/portal-data";

export default async function StaffCalendarPage() {
  const session = await getStaffSessionContext();
  if (!session) redirect("/staff/login");

  const { ctx, staffDb } = session;
  const now = new Date();
  const initialDateKey = new Intl.DateTimeFormat("en-CA", {
    timeZone: ctx.timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);

  const fromIso = new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString();
  const toIso = new Date(now.getTime() + 10 * 24 * 60 * 60 * 1000).toISOString();

  const [catalog, apptsRes, excRes, busyRes] = await Promise.all([
    getStaffCatalog(staffDb, ctx.clinicId),
    staffDb
      .from("appointments")
      .select(
        "id, reference_code, status, source, starts_at, ends_at, provider_id, chair_id, patients(first_name, last_name), services(name), providers(display_name), resources(name)"
      )
      .eq("clinic_id", ctx.clinicId)
      .gte("ends_at", fromIso)
      .lte("starts_at", toIso)
      .order("starts_at", { ascending: true }),
    staffDb
      .from("availability_exceptions")
      .select("id, kind, starts_at, ends_at, reason, provider_id")
      .eq("clinic_id", ctx.clinicId)
      .gte("ends_at", fromIso)
      .lte("starts_at", toIso),
    staffDb
      .from("calendar_busy_blocks")
      .select("id, provider_id, starts_at, ends_at, summary_label")
      .eq("clinic_id", ctx.clinicId)
      .gte("ends_at", fromIso)
      .lte("starts_at", toIso),
  ]);

  return (
    <StaffCalendarClient
      timezone={ctx.timezone}
      initialDateKey={initialDateKey}
      initialAppointments={(apptsRes.data ?? []) as unknown as CalendarAppointmentItem[]}
      initialExceptions={(excRes.data ?? []) as unknown as CalendarExceptionItem[]}
      initialBusyBlocks={(busyRes.data ?? []) as unknown as CalendarBusyBlockItem[]}
      providers={catalog.providers}
      canSync={ctx.role === "admin" || ctx.role === "manager"}
    />
  );
}
