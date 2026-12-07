import { NextRequest, NextResponse } from "next/server";
import { Resend } from "resend";
import { createServiceRoleClient } from "@/lib/server/supabase/server";

export async function POST(request: NextRequest) {
  const webhookSecret = process.env.RESEND_WEBHOOK_SECRET;
  if (!webhookSecret) {
    return NextResponse.json(
      { ok: false, code: "WEBHOOK_NOT_CONFIGURED" },
      { status: 503 }
    );
  }

  const svixId = request.headers.get("svix-id");
  const svixTimestamp = request.headers.get("svix-timestamp");
  const svixSignature = request.headers.get("svix-signature");

  if (!svixId || !svixTimestamp || !svixSignature) {
    return NextResponse.json(
      { ok: false, code: "MISSING_SIGNATURE_HEADERS" },
      { status: 400 }
    );
  }

  const rawBody = await request.text();
  const resend = new Resend(process.env.RESEND_API_KEY || "re_verify_only");

  let event: ReturnType<typeof resend.webhooks.verify>;
  try {
    event = resend.webhooks.verify({
      payload: rawBody,
      headers: {
        id: svixId,
        timestamp: svixTimestamp,
        signature: svixSignature,
      },
      webhookSecret,
    });
  } catch {
    return NextResponse.json(
      { ok: false, code: "INVALID_SIGNATURE" },
      { status: 401 }
    );
  }

  const db = createServiceRoleClient();
  const emailId =
    typeof (event.data as { email_id?: unknown })?.email_id === "string"
      ? (event.data as { email_id: string }).email_id
      : null;

  let clinicId: string | null = null;
  let notificationJobId: string | null = null;
  let appointmentId: string | null = null;

  if (emailId) {
    const { data: job } = await db
      .from("notification_jobs")
      .select("id, clinic_id, appointment_id")
      .eq("provider_message_id", emailId)
      .maybeSingle();

    if (job) {
      clinicId = job.clinic_id;
      notificationJobId = job.id;
      appointmentId = job.appointment_id;
    }
  }

  // Deduplicate by svix-id (provider_event_id unique constraint)
  const { error: insertErr } = await db.from("delivery_events").insert({
    clinic_id: clinicId,
    notification_job_id: notificationJobId,
    provider_event_id: svixId,
    event_type: event.type,
    payload: event as unknown as Record<string, unknown>,
  });

  if (insertErr && insertErr.code === "23505") {
    return NextResponse.json({ ok: true, deduplicated: true });
  }
  if (insertErr) {
    console.error("[POST /api/webhooks/resend] insert error:", insertErr);
    return NextResponse.json(
      { ok: false, code: "DB_ERROR" },
      { status: 500 }
    );
  }

  if (
    notificationJobId &&
    (event.type === "email.bounced" ||
      event.type === "email.complained" ||
      event.type === "email.failed")
  ) {
    await db
      .from("notification_jobs")
      .update({
        status: "failed",
        last_error: `Resend event: ${event.type}`,
      })
      .eq("id", notificationJobId);

    if (clinicId) {
      const { data: loc } = await db
        .from("locations")
        .select("id")
        .eq("clinic_id", clinicId)
        .limit(1)
        .maybeSingle();

      if (loc) {
        await db.from("support_cases").insert({
          clinic_id: clinicId,
          location_id: loc.id,
          appointment_id: appointmentId,
          case_type: "callback",
          urgency: "urgent",
          status: "open",
          summary: `Email delivery ${event.type} for notification job ${notificationJobId}. Follow up with patient by phone.`,
        });
      }
    }
  }

  return NextResponse.json({ ok: true });
}
