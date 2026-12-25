import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { syncAppointmentToCalendar } from "../calendar/registry";
import { drainNotificationJobs, enqueueFrontDeskAlert } from "../email/outbox";

export async function dispatchBookingSideEffects(
  db: SupabaseClient,
  params: {
    clinicId: string;
    appointmentId: string;
    referenceCode: string;
    startsAt?: string | null;
    timezone?: string | null;
    alertTitle?: string;
    alertSummary?: string;
    dedupeKey: string;
  }
): Promise<void> {
  const tasks: Array<Promise<unknown>> = [
    syncAppointmentToCalendar(db, params.clinicId, params.appointmentId).catch(
      (err) => console.error("[dispatchBookingSideEffects:calendar]", err)
    ),
  ];

  if (params.alertTitle && params.alertSummary) {
    tasks.push(
      enqueueFrontDeskAlert(db, {
        clinicId: params.clinicId,
        appointmentId: params.appointmentId,
        referenceCode: params.referenceCode,
        startsAt: params.startsAt ?? null,
        timezone: params.timezone ?? "America/Los_Angeles",
        alertTitle: params.alertTitle,
        alertSummary: params.alertSummary,
        dedupeKey: params.dedupeKey,
      }).catch((err) => console.error("[dispatchBookingSideEffects:alert]", err))
    );
  }

  await Promise.all(tasks);

  // Trigger non-blocking immediate outbox drain so confirmation/alert emails go out promptly
  void drainNotificationJobs(db, { clinicId: params.clinicId, limit: 10 }).catch(
    (err) => console.error("[dispatchBookingSideEffects:drain]", err)
  );
}
