import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { buildIcsCalendar } from "../calendar/ics";
import { getSmsAdapter } from "../sms/adapter";
import { resolveEmailAdapter } from "./registry";
import { renderClinicEmailTemplate, renderClinicSmsTemplate } from "./templates";

export interface OutboxDrainResult {
  skipped: boolean;
  reason?: string;
  processed: number;
  sent: number;
  cancelled: number;
  failed: number;
}

const MAX_ATTEMPTS = 5;

export function isResendConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY);
}

export async function enqueueStaffInvitationEmail(
  db: SupabaseClient,
  params: {
    clinicId: string;
    invitationId: string;
    email: string;
    role: string;
    rawToken: string;
    expiresAt: string;
  }
): Promise<void> {
  const siteUrl =
    process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const inviteUrl = `${siteUrl.replace(/\/$/, "")}/staff/invite?token=${encodeURIComponent(
    params.rawToken
  )}`;

  const { error } = await db.from("notification_jobs").insert({
    clinic_id: params.clinicId,
    invitation_id: params.invitationId,
    channel: "email",
    template_key: "staff_invitation",
    recipient_email: params.email.toLowerCase(),
    idempotency_key: `invite:${params.invitationId}:${params.expiresAt}`,
    payload: {
      role: params.role,
      inviteUrl,
      expiresAt: params.expiresAt,
    },
  });

  if (error) {
    console.error("[enqueueStaffInvitationEmail] error:", error);
  }
}

export async function enqueueFrontDeskAlert(
  db: SupabaseClient,
  params: {
    clinicId: string;
    appointmentId?: string | null;
    referenceCode?: string | null;
    startsAt?: string | null;
    timezone?: string | null;
    alertTitle: string;
    alertSummary: string;
    dedupeKey: string;
  }
): Promise<void> {
  const { data: clinic } = await db
    .from("clinics")
    .select("front_desk_alert_email, front_desk_alert_phone, sms_alerts_enabled, email")
    .eq("id", params.clinicId)
    .maybeSingle();

  if (!clinic) return;

  const alertEmail = clinic.front_desk_alert_email || clinic.email;
  const payload = {
    reference_code: params.referenceCode ?? "",
    starts_at: params.startsAt ?? null,
    timezone: params.timezone ?? "America/Los_Angeles",
    alert_title: params.alertTitle,
    alert_summary: params.alertSummary,
  };

  if (alertEmail) {
    await db
      .from("notification_jobs")
      .insert({
        clinic_id: params.clinicId,
        appointment_id: params.appointmentId ?? null,
        channel: "email",
        template_key: "front_desk_alert",
        recipient_email: alertEmail.toLowerCase(),
        idempotency_key: `alert:email:${params.dedupeKey}`,
        payload,
      })
      .then(({ error }) => {
        if (error && error.code !== "23505") {
          console.error("[enqueueFrontDeskAlert:email]", error);
        }
      });
  }

  if (clinic.sms_alerts_enabled && clinic.front_desk_alert_phone) {
    await db
      .from("notification_jobs")
      .insert({
        clinic_id: params.clinicId,
        appointment_id: params.appointmentId ?? null,
        channel: "sms",
        template_key: "front_desk_alert",
        recipient_email: null,
        recipient_phone: clinic.front_desk_alert_phone,
        idempotency_key: `alert:sms:${params.dedupeKey}`,
        payload,
      })
      .then(({ error }) => {
        if (error && error.code !== "23505") {
          console.error("[enqueueFrontDeskAlert:sms]", error);
        }
      });
  }
}

export function shouldCancelScheduledNotification(params: {
  templateKey: string;
  jobAppointmentVersion: number | null;
  appointmentStatus: string;
  appointmentVersion: number;
}): boolean {
  if (params.templateKey === "booking_reminder") {
    if (!["confirmed", "arrived"].includes(params.appointmentStatus)) {
      return true;
    }
    if (
      params.jobAppointmentVersion !== null &&
      params.appointmentVersion !== params.jobAppointmentVersion
    ) {
      return true;
    }
  }
  return false;
}

export async function drainNotificationJobs(
  db: SupabaseClient,
  options?: { clinicId?: string; limit?: number }
): Promise<OutboxDrainResult> {
  const hasAnyProvider = Boolean(
    process.env.RESEND_API_KEY ||
      process.env.GOOGLE_CLIENT_ID ||
      process.env.TWILIO_ACCOUNT_SID
  );

  if (!hasAnyProvider) {
    return {
      skipped: true,
      reason: "No email or SMS delivery adapter is configured.",
      processed: 0,
      sent: 0,
      cancelled: 0,
      failed: 0,
    };
  }

  const siteUrl =
    process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const nowIso = new Date().toISOString();

  let query = db
    .from("notification_jobs")
    .select("*")
    .eq("status", "pending")
    .lte("scheduled_for", nowIso)
    .lt("attempts", MAX_ATTEMPTS)
    .order("created_at", { ascending: true })
    .limit(options?.limit ?? 25);

  if (options?.clinicId) {
    query = query.eq("clinic_id", options.clinicId);
  }

  const { data: pendingJobs, error } = await query;
  if (error) throw error;

  let processed = 0;
  let sent = 0;
  let cancelled = 0;
  let failed = 0;
  const smsAdapter = getSmsAdapter();

  for (const job of pendingJobs ?? []) {
    const nextAttempt = Number(job.attempts ?? 0) + 1;

    const { data: claimed } = await db
      .from("notification_jobs")
      .update({ status: "processing", attempts: nextAttempt })
      .eq("id", job.id)
      .eq("status", "pending")
      .select("*")
      .maybeSingle();

    if (!claimed) continue;
    processed += 1;

    try {
      const { data: clinic } = await db
        .from("clinics")
        .select("name, phone, address_line1, city, state, postal_code, email_provider")
        .eq("id", claimed.clinic_id)
        .maybeSingle();

      const clinicName = clinic?.name ?? "Culver City Family Dental Center";
      const clinicPhone = clinic?.phone ?? "(310) 642-5999";
      const clinicAddress = clinic
        ? `${clinic.address_line1}, ${clinic.city}, ${clinic.state} ${clinic.postal_code}`
        : "5859 Uplander Way, Culver City, CA 90230";

      interface OutboxApptRow {
        id: string;
        status: string;
        version: number;
        patient_id: string;
        starts_at: string;
        ends_at: string;
        reference_code: string;
        services?: { name?: string } | null;
      }

      let apptDetails: OutboxApptRow | null = null;

      if (claimed.appointment_id) {
        const { data: appt } = await db
          .from("appointments")
          .select("id, status, version, patient_id, starts_at, ends_at, reference_code, services(name)")
          .eq("clinic_id", claimed.clinic_id)
          .eq("id", claimed.appointment_id)
          .maybeSingle();

        apptDetails = (appt as unknown as OutboxApptRow | null) ?? null;

        if (
          !apptDetails ||
          shouldCancelScheduledNotification({
            templateKey: claimed.template_key,
            jobAppointmentVersion: claimed.appointment_version,
            appointmentStatus: apptDetails.status,
            appointmentVersion: apptDetails.version,
          })
        ) {
          await db
            .from("notification_jobs")
            .update({
              status: "cancelled",
              last_error: "Superseded or inactive appointment",
            })
            .eq("id", claimed.id);
          cancelled += 1;
          continue;
        }

        if (claimed.template_key === "booking_reminder") {
          const { data: prefs } = await db
            .from("contact_preferences")
            .select("email_opt_in, sms_opt_in")
            .eq("clinic_id", claimed.clinic_id)
            .eq("patient_id", apptDetails.patient_id)
            .maybeSingle();

          const optedOut =
            claimed.channel === "sms"
              ? !prefs?.sms_opt_in
              : Boolean(prefs && prefs.email_opt_in === false);

          if (optedOut) {
            await db
              .from("notification_jobs")
              .update({
                status: "cancelled",
                last_error: `Patient opted out of ${claimed.channel} reminders`,
              })
              .eq("id", claimed.id);
            cancelled += 1;
            continue;
          }
        }
      }

      const payload = (claimed.payload as Record<string, unknown>) ?? {};

      if (claimed.channel === "sms") {
        if (!smsAdapter.isConfigured() || !claimed.recipient_phone) {
          await db
            .from("notification_jobs")
            .update({
              status: "pending",
              attempts: nextAttempt - 1,
              last_error: "Twilio SMS adapter is not configured.",
            })
            .eq("id", claimed.id);
          continue;
        }

        const smsBody = renderClinicSmsTemplate({
          templateKey: claimed.template_key,
          clinicShortName: "Dr. Ferrari Dental",
          clinicPhone,
          siteUrl,
          payload,
        });

        const smsResult = await smsAdapter.send({
          toPhoneE164: claimed.recipient_phone,
          body: smsBody,
        });

        await db
          .from("notification_jobs")
          .update({
            status: "sent",
            provider_message_id: smsResult.providerMessageId,
            last_error: null,
          })
          .eq("id", claimed.id);
        sent += 1;
        continue;
      }

      // Email channel via EmailProviderAdapter (Gmail or Resend)
      const resolved = await resolveEmailAdapter(
        db,
        claimed.clinic_id,
        clinic?.email_provider
      );

      if (!resolved || !claimed.recipient_email) {
        await db
          .from("notification_jobs")
          .update({
            status: "pending",
            attempts: nextAttempt - 1,
            last_error: "No EmailProviderAdapter (Gmail or Resend) configured.",
          })
          .eq("id", claimed.id);
        continue;
      }

      const rendered = renderClinicEmailTemplate({
        templateKey: claimed.template_key,
        clinicName,
        clinicPhone,
        siteUrl,
        payload,
      });

      const attachments = [];
      if (
        apptDetails &&
        (claimed.template_key === "booking_confirmed" ||
          claimed.template_key === "booking_rescheduled")
      ) {
        const serviceName = apptDetails.services?.name ?? "Dental Visit";
        const icsContent = buildIcsCalendar({
          calendarName: clinicName,
          method: "REQUEST",
          events: [
            {
              uid: `${apptDetails.id}@drcrisferrari.com`,
              summary: `${clinicName}: ${serviceName}`,
              description: `Reference: ${apptDetails.reference_code}\nManage visit: ${siteUrl.replace(/\/$/, "")}/booking/manage?ref=${encodeURIComponent(apptDetails.reference_code)}`,
              location: clinicAddress,
              startsAt: apptDetails.starts_at,
              endsAt: apptDetails.ends_at,
              status: "CONFIRMED",
              sequence: apptDetails.version,
            },
          ],
        });
        attachments.push({
          filename: `appointment-${apptDetails.reference_code}.ics`,
          contentType: "text/calendar; charset=utf-8; method=REQUEST",
          content: icsContent,
        });
      }

      const sendResult = await resolved.adapter.send({
        from: resolved.senderEmail,
        to: [claimed.recipient_email],
        subject: rendered.subject,
        text: rendered.text,
        html: rendered.html,
        idempotencyKey: claimed.idempotency_key,
        attachments,
      });

      await db
        .from("notification_jobs")
        .update({
          status: "sent",
          provider_message_id: sendResult.providerMessageId || null,
          last_error: null,
        })
        .eq("id", claimed.id);
      sent += 1;
    } catch (sendErr) {
      const msg = sendErr instanceof Error ? sendErr.message : "Notification send failed";
      const terminal = nextAttempt >= MAX_ATTEMPTS;
      await db
        .from("notification_jobs")
        .update({
          status: terminal ? "failed" : "pending",
          last_error: msg,
        })
        .eq("id", claimed.id);
      failed += 1;
    }
  }

  return { skipped: false, processed, sent, cancelled, failed };
}
