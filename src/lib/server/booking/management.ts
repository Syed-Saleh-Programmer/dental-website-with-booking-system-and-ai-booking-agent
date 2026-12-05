import "server-only";
import { randomBytes } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { hashToken, normalizeEmail, normalizePhoneE164 } from "./validation";

export const DEFAULT_CLINIC_SLUG = "culver-city";

export interface ClinicContext {
  clinicId: string;
  locationId: string;
  timezone: string;
  name: string;
  onlineBookingEnabled: boolean;
  reviewHoldHours: number;
  reviewCutoffMinutes: number;
}

export async function getDefaultClinicContext(
  db: SupabaseClient
): Promise<ClinicContext | null> {
  const { data: clinic, error: cErr } = await db
    .from("clinics")
    .select(
      "id, name, timezone, online_booking_enabled, review_hold_hours, review_cutoff_minutes"
    )
    .eq("slug", DEFAULT_CLINIC_SLUG)
    .maybeSingle();

  if (cErr) throw cErr;
  if (!clinic) return null;

  const { data: location, error: lErr } = await db
    .from("locations")
    .select("id")
    .eq("clinic_id", clinic.id)
    .eq("is_active", true)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (lErr) throw lErr;
  if (!location) return null;

  return {
    clinicId: clinic.id,
    locationId: location.id,
    timezone: clinic.timezone,
    name: clinic.name,
    onlineBookingEnabled: clinic.online_booking_enabled,
    reviewHoldHours: clinic.review_hold_hours,
    reviewCutoffMinutes: clinic.review_cutoff_minutes,
  };
}

export async function issueManagementToken(
  db: SupabaseClient,
  clinicId: string,
  appointmentId: string,
  appointmentEndsAtIso: string,
  channel: "email" | "sms" = "email"
): Promise<string> {
  const rawToken = randomBytes(24).toString("base64url");
  const tokenHash = hashToken(rawToken);
  const fourteenDaysOut = Date.now() + 14 * 24 * 60 * 60 * 1000;
  const afterVisit = new Date(appointmentEndsAtIso).getTime() + 24 * 60 * 60 * 1000;
  const expiresAt = new Date(Math.max(Date.now() + 60 * 60 * 1000, Math.min(fourteenDaysOut, afterVisit))).toISOString();

  const { error } = await db.from("appointment_management_tokens").insert({
    clinic_id: clinicId,
    appointment_id: appointmentId,
    token_hash: tokenHash,
    channel,
    expires_at: expiresAt,
    last_verified_at: new Date().toISOString(),
  });

  if (error) throw error;
  return rawToken;
}

export interface VerifiedManagedAppointment {
  appointmentId: string;
  clinicId: string;
  locationId: string;
  referenceCode: string;
  status: string;
  startsAt: string;
  endsAt: string;
  timezone: string;
  version: number;
  serviceId: string;
  serviceKey: string;
  serviceName: string;
  bookingMode: "auto_confirm" | "staff_review";
  providerName: string;
  holdExpiresAt: string | null;
  holdStatus: string | null;
  followUpRequired: boolean;
}

export async function verifyAndLoadManagedAppointment(
  db: SupabaseClient,
  params: {
    clinicId: string;
    token?: string;
    referenceCode?: string;
    contact?: string;
  }
): Promise<
  | { ok: true; data: VerifiedManagedAppointment }
  | { ok: false; status: number; code: string; message: string }
> {
  let appointmentId: string | null = null;

  if (params.token && params.token.trim().length > 0) {
    const tokenHash = hashToken(params.token.trim());
    const { data: tokRow, error: tokErr } = await db
      .from("appointment_management_tokens")
      .select("appointment_id, expires_at, revoked_at")
      .eq("clinic_id", params.clinicId)
      .eq("token_hash", tokenHash)
      .maybeSingle();

    if (tokErr) throw tokErr;
    if (!tokRow || tokRow.revoked_at) {
      return {
        ok: false,
        status: 401,
        code: "INVALID_TOKEN",
        message: "Management code is invalid or has been revoked.",
      };
    }
    if (new Date(tokRow.expires_at).getTime() <= Date.now()) {
      return {
        ok: false,
        status: 401,
        code: "TOKEN_EXPIRED",
        message: "Management session has expired. Verify with your reference code and email/phone.",
      };
    }
    appointmentId = tokRow.appointment_id as string;
  } else if (params.referenceCode && params.contact) {
    const ref = params.referenceCode.trim().toUpperCase();
    const emailNorm = normalizeEmail(params.contact);
    const phoneNorm = normalizePhoneE164(params.contact);

    const { data: apptRow, error: apptErr } = await db
      .from("appointments")
      .select("id, patient_id")
      .eq("clinic_id", params.clinicId)
      .eq("reference_code", ref)
      .maybeSingle();

    if (apptErr) throw apptErr;
    if (!apptRow) {
      return {
        ok: false,
        status: 404,
        code: "NOT_FOUND",
        message: "No appointment matched that reference and contact.",
      };
    }

    const { data: contacts, error: cErr } = await db
      .from("patient_contacts")
      .select("email_normalized, phone_e164")
      .eq("clinic_id", params.clinicId)
      .eq("patient_id", apptRow.patient_id);

    if (cErr) throw cErr;

    const matched = (contacts ?? []).some(
      (c) =>
        (emailNorm && c.email_normalized === emailNorm) ||
        (phoneNorm && c.phone_e164 === phoneNorm)
    );

    if (!matched) {
      return {
        ok: false,
        status: 403,
        code: "VERIFICATION_FAILED",
        message: "No appointment matched that reference and contact.",
      };
    }

    appointmentId = apptRow.id as string;
  } else {
    return {
      ok: false,
      status: 400,
      code: "VALIDATION_ERROR",
      message: "Provide a management token or a booking reference with email/phone.",
    };
  }

  const { data: appt, error } = await db
    .from("appointments")
    .select(
      "id, clinic_id, location_id, reference_code, status, starts_at, ends_at, timezone, version, service_id, provider_id, follow_up_required"
    )
    .eq("clinic_id", params.clinicId)
    .eq("id", appointmentId)
    .maybeSingle();

  if (error) throw error;
  if (!appt) {
    return {
      ok: false,
      status: 404,
      code: "NOT_FOUND",
      message: "Appointment not found.",
    };
  }

  const [serviceRes, providerRes, holdRes] = await Promise.all([
    db
      .from("services")
      .select("service_key, name, booking_mode")
      .eq("clinic_id", params.clinicId)
      .eq("id", appt.service_id)
      .maybeSingle(),
    db
      .from("providers")
      .select("display_name, credentials")
      .eq("clinic_id", params.clinicId)
      .eq("id", appt.provider_id)
      .maybeSingle(),
    db
      .from("booking_holds")
      .select("status, expires_at")
      .eq("clinic_id", params.clinicId)
      .eq("appointment_id", appt.id)
      .maybeSingle(),
  ]);

  if (serviceRes.error) throw serviceRes.error;
  if (providerRes.error) throw providerRes.error;
  if (holdRes.error) throw holdRes.error;

  const providerLabel = providerRes.data
    ? providerRes.data.credentials
      ? `${providerRes.data.display_name}, ${providerRes.data.credentials}`
      : providerRes.data.display_name
    : "Clinic Provider";

  return {
    ok: true,
    data: {
      appointmentId: appt.id,
      clinicId: appt.clinic_id,
      locationId: appt.location_id,
      referenceCode: appt.reference_code,
      status: appt.status,
      startsAt: appt.starts_at,
      endsAt: appt.ends_at,
      timezone: appt.timezone,
      version: appt.version,
      serviceId: appt.service_id,
      serviceKey: serviceRes.data?.service_key ?? "",
      serviceName: serviceRes.data?.name ?? "Dental Visit",
      bookingMode:
        (serviceRes.data?.booking_mode as "auto_confirm" | "staff_review") ??
        "auto_confirm",
      providerName: providerLabel,
      holdExpiresAt: holdRes.data?.expires_at ?? null,
      holdStatus: holdRes.data?.status ?? null,
      followUpRequired: Boolean(appt.follow_up_required),
    },
  };
}
