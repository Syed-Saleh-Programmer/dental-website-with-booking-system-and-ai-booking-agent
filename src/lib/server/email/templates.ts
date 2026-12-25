import { sanitizeAsciiSmsBody } from "../sms/adapter";

export interface EmailTemplateContent {
  subject: string;
  text: string;
  html: string;
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function formatVisitWhen(startsAt?: unknown, timezone?: unknown): string | null {
  if (typeof startsAt !== "string" || !startsAt) return null;
  const tz =
    typeof timezone === "string" && timezone ? timezone : "America/Los_Angeles";
  try {
    return new Intl.DateTimeFormat("en-US", {
      timeZone: tz,
      weekday: "short",
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
      timeZoneName: "short",
    }).format(new Date(startsAt));
  } catch {
    return startsAt;
  }
}

export function renderClinicEmailTemplate(params: {
  templateKey: string;
  clinicName: string;
  clinicPhone: string;
  siteUrl: string;
  payload: Record<string, unknown>;
}): EmailTemplateContent {
  const { templateKey, clinicName, clinicPhone, siteUrl, payload } = params;
  const ref = typeof payload.reference_code === "string" ? payload.reference_code : "";
  const when = formatVisitWhen(payload.starts_at, payload.timezone);
  const baseUrl = siteUrl.replace(/\/$/, "");
  const manageUrl = ref
    ? `${baseUrl}/booking/manage?ref=${encodeURIComponent(ref)}`
    : `${baseUrl}/booking/manage`;

  if (templateKey === "staff_invitation") {
    const role = typeof payload.role === "string" ? payload.role : "staff";
    const inviteUrl =
      typeof payload.inviteUrl === "string"
        ? payload.inviteUrl
        : `${baseUrl}/staff/invite`;
    const subject = `You are invited to ${clinicName} Staff Portal`;
    const text = [
      `You have been invited to join ${clinicName} as ${role}.`,
      `Accept your invitation here: ${inviteUrl}`,
      `If you did not expect this invitation, you can ignore this email.`,
    ].join("\n\n");
    const html = `<p>You have been invited to join <strong>${escapeHtml(clinicName)}</strong> as <strong>${escapeHtml(role)}</strong>.</p><p><a href="${escapeHtml(inviteUrl)}">Accept Staff Invitation</a></p><p>If you did not expect this invitation, you can ignore this email.</p>`;
    return { subject, text, html };
  }

  if (templateKey === "front_desk_alert") {
    const eventLabel =
      typeof payload.alert_title === "string"
        ? payload.alert_title
        : "New Clinic Action Required";
    const details =
      typeof payload.alert_summary === "string" ? payload.alert_summary : "";
    const staffUrl = `${baseUrl}/staff`;
    const subject = `[Front Desk] ${eventLabel}${ref ? ` (${ref})` : ""}`;
    const text = [
      eventLabel,
      ref ? `Reference: ${ref}` : null,
      when ? `Requested time: ${when}` : null,
      details || null,
      `Open Staff Portal: ${staffUrl}`,
    ]
      .filter(Boolean)
      .join("\n\n");
    const html = [
      `<p><strong>${escapeHtml(eventLabel)}</strong></p>`,
      ref ? `<p><strong>Reference:</strong> ${escapeHtml(ref)}</p>` : "",
      when ? `<p><strong>Time:</strong> ${escapeHtml(when)}</p>` : "",
      details ? `<p>${escapeHtml(details)}</p>` : "",
      `<p><a href="${escapeHtml(staffUrl)}">Review in Staff Portal</a></p>`,
    ]
      .filter(Boolean)
      .join("\n");
    return { subject, text, html };
  }

  let subject = `${clinicName}: Appointment Update`;
  let headline = "Your appointment record was updated.";

  switch (templateKey) {
    case "booking_confirmed":
      subject = `${clinicName}: Appointment Confirmed (${ref || "Confirmed"})`;
      headline = "Your dental appointment is confirmed.";
      break;
    case "booking_requested":
    case "request_received":
    case "hold_received":
      subject = `${clinicName}: Appointment Request Received (${ref || "Pending"})`;
      headline =
        "We received your appointment request and are holding your selected time for staff review.";
      break;
    case "booking_rescheduled":
      subject = `${clinicName}: Appointment Rescheduled (${ref || "Updated"})`;
      headline = "Your dental appointment time has been updated.";
      break;
    case "booking_cancelled":
      subject = `${clinicName}: Appointment Cancelled (${ref || "Cancelled"})`;
      headline = "Your dental appointment has been cancelled.";
      break;
    case "request_declined":
      subject = `${clinicName}: Appointment Request Update (${ref || "Update"})`;
      headline =
        "We were unable to confirm the requested appointment time. Please select a new time or call our office.";
      break;
    case "booking_reminder":
      subject = `${clinicName}: Upcoming Visit Reminder (${ref || "Reminder"})`;
      headline = "This is a reminder for your upcoming dental appointment.";
      break;
  }

  const lines = [
    headline,
    ref ? `Reference: ${ref}` : null,
    when ? `Scheduled time: ${when}` : null,
    `Manage your visit: ${manageUrl}`,
    `Questions? Call ${clinicName} at ${clinicPhone}.`,
  ].filter(Boolean) as string[];

  const htmlParts = [
    `<p>${escapeHtml(headline)}</p>`,
    ref ? `<p><strong>Reference:</strong> ${escapeHtml(ref)}</p>` : "",
    when ? `<p><strong>Scheduled time:</strong> ${escapeHtml(when)}</p>` : "",
    `<p><a href="${escapeHtml(manageUrl)}">View or manage your appointment</a></p>`,
    `<p>Questions? Call ${escapeHtml(clinicName)} at ${escapeHtml(clinicPhone)}.</p>`,
  ].filter(Boolean);

  return {
    subject,
    text: lines.join("\n\n"),
    html: htmlParts.join("\n"),
  };
}

/**
 * Generates PHI-minimized plain ASCII SMS text (<= 160 chars) for patient
 * reminders and front-desk operational alerts.
 */
export function renderClinicSmsTemplate(params: {
  templateKey: string;
  clinicShortName: string;
  clinicPhone: string;
  siteUrl: string;
  payload: Record<string, unknown>;
}): string {
  const { templateKey, clinicShortName, clinicPhone, siteUrl, payload } = params;
  const ref = typeof payload.reference_code === "string" ? payload.reference_code : "";
  const when = formatVisitWhen(payload.starts_at, payload.timezone);
  const manageUrl = ref
    ? `${siteUrl.replace(/\/$/, "")}/booking/manage?ref=${encodeURIComponent(ref)}`
    : `${siteUrl.replace(/\/$/, "")}/booking/manage`;

  if (templateKey === "front_desk_alert") {
    const title =
      typeof payload.alert_title === "string" ? payload.alert_title : "New alert";
    return sanitizeAsciiSmsBody(
      `${clinicShortName}: ${title}${ref ? ` (${ref})` : ""}. Check Staff Portal.`,
      160
    );
  }

  if (templateKey === "booking_reminder") {
    return sanitizeAsciiSmsBody(
      `${clinicShortName}: Reminder for visit${when ? ` on ${when}` : ""}. Manage: ${manageUrl} or call ${clinicPhone}`,
      160
    );
  }

  return sanitizeAsciiSmsBody(
    `${clinicShortName}: Booking update${ref ? ` (${ref})` : ""}. Details: ${manageUrl}`,
    160
  );
}
