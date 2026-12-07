import "server-only";
import { Resend } from "resend";
import type { SupabaseClient } from "@supabase/supabase-js";
import { renderClinicEmailTemplate } from "./templates";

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
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    return {
      skipped: true,
      reason: "RESEND_API_KEY is not configured.",
      processed: 0,
      sent: 0,
      cancelled: 0,
      failed: 0,
    };
  }

  const fromEmail =
    process.env.RESEND_FROM_EMAIL || "appointments@drcrisferrari.com";
  const siteUrl =
    process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const resend = new Resend(apiKey);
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

  for (const job of pendingJobs ?? []) {
    const nextAttempt = Number(job.attempts ?? 0) + 1;

    // Atomically claim the job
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
        .select("name, phone")
        .eq("id", claimed.clinic_id)
        .maybeSingle();

      if (claimed.appointment_id) {
        const { data: appt } = await db
          .from("appointments")
          .select("status, version, patient_id")
          .eq("clinic_id", claimed.clinic_id)
          .eq("id", claimed.appointment_id)
          .maybeSingle();

        if (
          !appt ||
          shouldCancelScheduledNotification({
            templateKey: claimed.template_key,
            jobAppointmentVersion: claimed.appointment_version,
            appointmentStatus: appt.status,
            appointmentVersion: appt.version,
          })
        ) {
          await db
            .from("notification_jobs")
            .update({ status: "cancelled", last_error: "Superseded or inactive appointment" })
            .eq("id", claimed.id);
          cancelled += 1;
          continue;
        }

        if (claimed.template_key === "booking_reminder") {
          const { data: prefs } = await db
            .from("contact_preferences")
            .select("email_opt_in")
            .eq("clinic_id", claimed.clinic_id)
            .eq("patient_id", appt.patient_id)
            .maybeSingle();

          if (prefs && prefs.email_opt_in === false) {
            await db
              .from("notification_jobs")
              .update({ status: "cancelled", last_error: "Patient opted out of email reminders" })
              .eq("id", claimed.id);
            cancelled += 1;
            continue;
          }
        }
      }

      const rendered = renderClinicEmailTemplate({
        templateKey: claimed.template_key,
        clinicName: clinic?.name ?? "Culver City Family Dental Center",
        clinicPhone: clinic?.phone ?? "(310) 642-5999",
        siteUrl,
        payload: (claimed.payload as Record<string, unknown>) ?? {},
      });

      const sendResult = await resend.emails.send(
        {
          from: fromEmail,
          to: [claimed.recipient_email],
          subject: rendered.subject,
          text: rendered.text,
          html: rendered.html,
        },
        {
          idempotencyKey: claimed.idempotency_key,
        }
      );

      if (sendResult.error) {
        throw new Error(sendResult.error.message);
      }

      await db
        .from("notification_jobs")
        .update({
          status: "sent",
          provider_message_id: sendResult.data?.id ?? null,
          last_error: null,
        })
        .eq("id", claimed.id);
      sent += 1;
    } catch (sendErr) {
      const msg = sendErr instanceof Error ? sendErr.message : "Email send failed";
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
