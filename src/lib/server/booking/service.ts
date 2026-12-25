import { randomBytes } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { computeAvailableSlots } from "./availability";
import {
  CancelInputSchema,
  CreateBookingInputSchema,
  HoldDecisionInputSchema,
  RescheduleInputSchema,
  StaffInviteInputSchema,
  hashPayload,
  hashToken,
  normalizeEmail,
  normalizePhoneE164,
} from "./validation";
import type {
  ActiveReservation,
  AvailabilityException,
  AvailabilityRule,
  AvailableSlot,
  BookableService,
  BookingCommandResult,
  BookingErrorCode,
  CancelOutcome,
  ChairResource,
  ClinicConfig,
  CreateBookingOutcome,
  HoldDecisionOutcome,
  ProviderSummary,
  RescheduleOutcome,
} from "./types";
import type { z } from "zod";

function mapRpcError<T>(payload: Record<string, unknown>): BookingCommandResult<T> {
  return {
    ok: false,
    code: (payload.code as BookingErrorCode) ?? "INVALID_STATE",
    message: String(payload.message ?? "Booking operation failed."),
  };
}

function parsePgRange(rangeStr: string): { startsAt: string; endsAt: string } {
  const trimmed = rangeStr.replace(/^[\[\(]/, "").replace(/[\]\)]$/, "");
  const [rawStart, rawEnd] = trimmed.split(",");
  const startsAt = new Date(rawStart.replace(/^"|"$/g, "")).toISOString();
  const endsAt = new Date(rawEnd.replace(/^"|"$/g, "")).toISOString();
  return { startsAt, endsAt };
}

/**
 * Shared server-side booking service used by the public website, staff portal,
 * and AI after-hours support agent. All mutations execute inside Postgres
 * transactions via SECURITY DEFINER RPCs.
 */
export class BookingService {
  constructor(private readonly db: SupabaseClient) {}

  async getClinicBySlug(slug: string): Promise<ClinicConfig | null> {
    const { data, error } = await this.db
      .from("clinics")
      .select("*")
      .eq("slug", slug)
      .maybeSingle();

    if (error) throw error;
    if (!data) return null;

    return {
      id: data.id,
      slug: data.slug,
      name: data.name,
      timezone: data.timezone,
      reviewHoldHours: data.review_hold_hours,
      reviewCutoffMinutes: data.review_cutoff_minutes,
      bookingHorizonDays: data.booking_horizon_days,
      slotStepMinutes: data.slot_step_minutes,
      onlineBookingEnabled: data.online_booking_enabled,
      aiSupportEnabled: data.ai_support_enabled,
    };
  }

  async listBookableServices(clinicId: string): Promise<BookableService[]> {
    const { data, error } = await this.db
      .from("services")
      .select("*")
      .eq("clinic_id", clinicId)
      .eq("is_active", true)
      .order("sort_order", { ascending: true });

    if (error) throw error;

    return (data ?? []).map((row) => ({
      id: row.id,
      clinicId: row.clinic_id,
      serviceKey: row.service_key,
      name: row.name,
      category: row.category,
      bookingMode: row.booking_mode,
      durationMinutes: row.duration_minutes,
      bufferMinutes: row.buffer_minutes,
      minNoticeMinutes: row.min_notice_minutes,
      reviewHoldHoursOverride: row.review_hold_hours_override,
      requiresProvider: row.requires_provider,
      requiresChair: row.requires_chair,
      sanityServiceSlug: row.sanity_service_slug,
      isActive: row.is_active,
    }));
  }

  async getAvailableSlots(params: {
    clinicId: string;
    locationId: string;
    serviceKey: string;
    fromDate: string;
    toDate: string;
    providerId?: string | null;
    now?: Date;
  }): Promise<BookingCommandResult<AvailableSlot[]>> {
    const { data: clinicRow, error: clinicErr } = await this.db
      .from("clinics")
      .select("*")
      .eq("id", params.clinicId)
      .maybeSingle();
    if (clinicErr) throw clinicErr;
    if (!clinicRow) {
      return { ok: false, code: "CLINIC_NOT_FOUND", message: "Clinic not found." };
    }

    const { data: serviceRow, error: svcErr } = await this.db
      .from("services")
      .select("*")
      .eq("clinic_id", params.clinicId)
      .eq("service_key", params.serviceKey)
      .eq("is_active", true)
      .maybeSingle();
    if (svcErr) throw svcErr;
    if (!serviceRow) {
      return { ok: false, code: "SERVICE_NOT_FOUND", message: "Service not found." };
    }

    const [providersRes, psRes, chairsRes, rulesRes, exceptionsRes, reservationsRes, busyBlocksRes] =
      await Promise.all([
        this.db
          .from("providers")
          .select("*")
          .eq("clinic_id", params.clinicId)
          .eq("location_id", params.locationId)
          .eq("is_active", true),
        this.db
          .from("provider_services")
          .select("provider_id, service_id")
          .eq("clinic_id", params.clinicId)
          .eq("service_id", serviceRow.id),
        this.db
          .from("resources")
          .select("*")
          .eq("clinic_id", params.clinicId)
          .eq("location_id", params.locationId)
          .eq("is_active", true),
        this.db
          .from("availability_rules")
          .select("*")
          .eq("clinic_id", params.clinicId)
          .eq("location_id", params.locationId)
          .eq("is_active", true),
        this.db
          .from("availability_exceptions")
          .select("*")
          .eq("clinic_id", params.clinicId)
          .eq("location_id", params.locationId),
        this.db
          .from("resource_reservations")
          .select("resource_kind, resource_id, occupied_range, appointment_id")
          .eq("clinic_id", params.clinicId)
          .is("released_at", null),
        this.db
          .from("calendar_busy_blocks")
          .select("id, provider_id, starts_at, ends_at, summary_label")
          .eq("clinic_id", params.clinicId),
      ]);

    for (const res of [providersRes, psRes, chairsRes, rulesRes, exceptionsRes, reservationsRes]) {
      if (res.error) throw res.error;
    }

    const eligibleProviderIds = new Set(
      (psRes.data ?? []).map((row) => row.provider_id as string)
    );

    const { data: activeHolds } = await this.db
      .from("booking_holds")
      .select("appointment_id, expires_at")
      .eq("clinic_id", params.clinicId)
      .eq("status", "active");

    const holdExpiryByAppt = new Map<string, string>(
      (activeHolds ?? []).map((h) => [h.appointment_id as string, h.expires_at as string])
    );

    const clinic: ClinicConfig = {
      id: clinicRow.id,
      slug: clinicRow.slug,
      name: clinicRow.name,
      timezone: clinicRow.timezone,
      reviewHoldHours: clinicRow.review_hold_hours,
      reviewCutoffMinutes: clinicRow.review_cutoff_minutes,
      bookingHorizonDays: clinicRow.booking_horizon_days,
      slotStepMinutes: clinicRow.slot_step_minutes,
      onlineBookingEnabled: clinicRow.online_booking_enabled,
      aiSupportEnabled: clinicRow.ai_support_enabled,
    };

    const service: BookableService = {
      id: serviceRow.id,
      clinicId: serviceRow.clinic_id,
      serviceKey: serviceRow.service_key,
      name: serviceRow.name,
      category: serviceRow.category,
      bookingMode: serviceRow.booking_mode,
      durationMinutes: serviceRow.duration_minutes,
      bufferMinutes: serviceRow.buffer_minutes,
      minNoticeMinutes: serviceRow.min_notice_minutes,
      reviewHoldHoursOverride: serviceRow.review_hold_hours_override,
      requiresProvider: serviceRow.requires_provider,
      requiresChair: serviceRow.requires_chair,
      sanityServiceSlug: serviceRow.sanity_service_slug,
      isActive: serviceRow.is_active,
    };

    const providers: ProviderSummary[] = (providersRes.data ?? []).map((p) => ({
      id: p.id,
      clinicId: p.clinic_id,
      locationId: p.location_id,
      slug: p.slug,
      displayName: p.display_name,
      credentials: p.credentials,
      languages: p.languages,
      serviceIds: eligibleProviderIds.has(p.id) ? [service.id] : [],
      isActive: p.is_active,
    }));

    const chairs: ChairResource[] = (chairsRes.data ?? []).map((c) => ({
      id: c.id,
      clinicId: c.clinic_id,
      locationId: c.location_id,
      code: c.code,
      name: c.name,
      resourceType: c.resource_type,
      isActive: c.is_active,
    }));

    const rules: AvailabilityRule[] = (rulesRes.data ?? []).map((r) => ({
      id: r.id,
      clinicId: r.clinic_id,
      locationId: r.location_id,
      providerId: r.provider_id,
      resourceId: r.resource_id,
      dayOfWeek: r.day_of_week,
      startLocalTime: r.start_local_time,
      endLocalTime: r.end_local_time,
      isActive: r.is_active,
    }));

    const exceptions: AvailabilityException[] = [
      ...(exceptionsRes.data ?? []).map((e) => ({
        id: e.id,
        clinicId: e.clinic_id,
        locationId: e.location_id,
        providerId: e.provider_id,
        resourceId: e.resource_id,
        kind: e.kind,
        startsAt: e.starts_at,
        endsAt: e.ends_at,
        reason: e.reason,
      })),
      ...(busyBlocksRes.data ?? []).map((b) => ({
        id: b.id,
        clinicId: params.clinicId,
        locationId: params.locationId,
        providerId: b.provider_id,
        resourceId: null,
        kind: "block" as const,
        startsAt: b.starts_at,
        endsAt: b.ends_at,
        reason: b.summary_label || "External Calendar Busy",
      })),
    ];

    const reservations: ActiveReservation[] = (reservationsRes.data ?? []).map((rr) => {
      const { startsAt, endsAt } = parsePgRange(rr.occupied_range as string);
      return {
        resourceKind: rr.resource_kind,
        resourceId: rr.resource_id,
        startsAt,
        endsAt,
        holdExpiresAt: rr.appointment_id
          ? holdExpiryByAppt.get(rr.appointment_id) ?? null
          : null,
      };
    });

    const slots = computeAvailableSlots({
      clinic,
      locationId: params.locationId,
      service,
      providers,
      chairs,
      rules,
      exceptions,
      reservations,
      fromDate: params.fromDate,
      toDate: params.toDate,
      providerId: params.providerId ?? null,
      now: params.now ?? new Date(),
    });

    return { ok: true, data: slots };
  }

  async createBookingOrRequest(
    rawInput: z.input<typeof CreateBookingInputSchema>,
    actorUserId: string | null = null
  ): Promise<BookingCommandResult<CreateBookingOutcome>> {
    const parsed = CreateBookingInputSchema.safeParse(rawInput);
    if (!parsed.success) {
      return {
        ok: false,
        code: "VALIDATION_ERROR",
        message: parsed.error.issues[0]?.message ?? "Invalid booking input.",
      };
    }

    const input = parsed.data;
    const emailNorm = normalizeEmail(input.patient.email);
    const phoneE164 = normalizePhoneE164(input.patient.phone);
    const requestHash = hashPayload({
      clinicId: input.clinicId,
      locationId: input.locationId,
      serviceId: input.serviceId,
      startsAt: input.startsAt,
      source: input.source,
      emailNorm,
      phoneE164,
      firstName: input.patient.firstName,
      lastName: input.patient.lastName,
      providerId: input.providerId ?? null,
    });

    const { data, error } = await this.db.rpc("create_booking_transaction", {
      p_clinic_id: input.clinicId,
      p_location_id: input.locationId,
      p_service_id: input.serviceId,
      p_starts_at: input.startsAt,
      p_source: input.source,
      p_idempotency_key: input.idempotencyKey,
      p_request_hash: requestHash,
      p_patient_first_name: input.patient.firstName,
      p_patient_last_name: input.patient.lastName,
      p_patient_email: emailNorm,
      p_patient_phone: phoneE164,
      p_preferred_language: input.patient.preferredLanguage,
      p_provider_id: input.providerId ?? null,
      p_chair_id: input.chairId ?? null,
      p_patient_notes: input.patientNotes,
      p_actor_user_id: actorUserId,
      p_bypass_notice: input.bypassNotice,
    });

    if (error) throw error;
    const res = data as Record<string, unknown>;
    if (!res.ok) return mapRpcError(res);

    return {
      ok: true,
      data: {
        appointmentId: res.appointment_id as string,
        referenceCode: res.reference_code as string,
        status: res.status as "confirmed" | "requested",
        bookingMode: res.booking_mode as "auto_confirm" | "staff_review",
        startsAt: res.starts_at as string,
        endsAt: res.ends_at as string,
        occupiedUntil: res.occupied_until as string,
        timezone: res.timezone as string,
        providerId: res.provider_id as string,
        chairId: res.chair_id as string,
        patientId: res.patient_id as string,
        holdExpiresAt: (res.hold_expires_at as string | null) ?? null,
      },
    };
  }

  async approveHold(
    rawInput: z.input<typeof HoldDecisionInputSchema>
  ): Promise<BookingCommandResult<HoldDecisionOutcome>> {
    const parsed = HoldDecisionInputSchema.safeParse(rawInput);
    if (!parsed.success) {
      return {
        ok: false,
        code: "VALIDATION_ERROR",
        message: parsed.error.issues[0]?.message ?? "Invalid approval input.",
      };
    }
    const input = parsed.data;
    const requestHash = hashPayload({
      action: "approve",
      clinicId: input.clinicId,
      appointmentId: input.appointmentId,
    });

    const { data, error } = await this.db.rpc("approve_booking_hold", {
      p_clinic_id: input.clinicId,
      p_appointment_id: input.appointmentId,
      p_actor_user_id: input.actorUserId,
      p_idempotency_key: input.idempotencyKey,
      p_request_hash: requestHash,
      p_decision_reason: input.decisionReason,
    });

    if (error) throw error;
    const res = data as Record<string, unknown>;
    if (!res.ok) return mapRpcError(res);

    return {
      ok: true,
      data: {
        appointmentId: res.appointment_id as string,
        referenceCode: res.reference_code as string,
        status: "confirmed",
        version: res.version as number,
      },
    };
  }

  async declineHold(
    rawInput: Omit<z.input<typeof HoldDecisionInputSchema>, "idempotencyKey">
  ): Promise<BookingCommandResult<HoldDecisionOutcome>> {
    const { data, error } = await this.db.rpc("decline_booking_hold", {
      p_clinic_id: rawInput.clinicId,
      p_appointment_id: rawInput.appointmentId,
      p_actor_user_id: rawInput.actorUserId,
      p_decision_reason: rawInput.decisionReason ?? "",
    });

    if (error) throw error;
    const res = data as Record<string, unknown>;
    if (!res.ok) return mapRpcError(res);

    return {
      ok: true,
      data: {
        appointmentId: res.appointment_id as string,
        referenceCode: res.reference_code as string,
        status: "declined",
        version: res.version as number,
      },
    };
  }

  async rescheduleAppointment(
    rawInput: z.input<typeof RescheduleInputSchema>
  ): Promise<BookingCommandResult<RescheduleOutcome>> {
    const parsed = RescheduleInputSchema.safeParse(rawInput);
    if (!parsed.success) {
      return {
        ok: false,
        code: "VALIDATION_ERROR",
        message: parsed.error.issues[0]?.message ?? "Invalid reschedule input.",
      };
    }

    const input = parsed.data;
    const requestHash = hashPayload({
      clinicId: input.clinicId,
      appointmentId: input.appointmentId,
      expectedVersion: input.expectedVersion,
      newStartsAt: input.newStartsAt,
      newProviderId: input.newProviderId ?? null,
      newChairId: input.newChairId ?? null,
    });

    const { data, error } = await this.db.rpc("reschedule_appointment_transaction", {
      p_clinic_id: input.clinicId,
      p_appointment_id: input.appointmentId,
      p_expected_version: input.expectedVersion,
      p_new_starts_at: input.newStartsAt,
      p_actor_type: input.actorType,
      p_actor_user_id: input.actorUserId ?? null,
      p_new_provider_id: input.newProviderId ?? null,
      p_new_chair_id: input.newChairId ?? null,
      p_reason: input.reason,
      p_idempotency_key: input.idempotencyKey ?? null,
      p_request_hash: requestHash,
    });

    if (error) throw error;
    const res = data as Record<string, unknown>;
    if (!res.ok) return mapRpcError(res);

    return {
      ok: true,
      data: {
        appointmentId: res.appointment_id as string,
        referenceCode: res.reference_code as string,
        status: res.status as RescheduleOutcome["status"],
        startsAt: res.starts_at as string,
        endsAt: res.ends_at as string,
        providerId: res.provider_id as string,
        chairId: res.chair_id as string,
        version: res.version as number,
      },
    };
  }

  async cancelAppointment(
    rawInput: z.input<typeof CancelInputSchema>
  ): Promise<BookingCommandResult<CancelOutcome>> {
    const parsed = CancelInputSchema.safeParse(rawInput);
    if (!parsed.success) {
      return {
        ok: false,
        code: "VALIDATION_ERROR",
        message: parsed.error.issues[0]?.message ?? "Invalid cancellation input.",
      };
    }

    const input = parsed.data;
    const { data, error } = await this.db.rpc("cancel_appointment_transaction", {
      p_clinic_id: input.clinicId,
      p_appointment_id: input.appointmentId,
      p_expected_version: input.expectedVersion,
      p_actor_type: input.actorType,
      p_actor_user_id: input.actorUserId ?? null,
      p_reason: input.reason,
    });

    if (error) throw error;
    const res = data as Record<string, unknown>;
    if (!res.ok) return mapRpcError(res);

    return {
      ok: true,
      data: {
        appointmentId: res.appointment_id as string,
        referenceCode: res.reference_code as string,
        status: "cancelled",
        version: res.version as number,
      },
    };
  }

  async inviteStaff(
    rawInput: z.input<typeof StaffInviteInputSchema>
  ): Promise<
    BookingCommandResult<{
      invitationId: string;
      rawToken: string;
      email: string;
      role: string;
      expiresAt: string;
    }>
  > {
    const parsed = StaffInviteInputSchema.safeParse(rawInput);
    if (!parsed.success) {
      return {
        ok: false,
        code: "VALIDATION_ERROR",
        message: parsed.error.issues[0]?.message ?? "Invalid invitation input.",
      };
    }
    const input = parsed.data;
    const rawToken = randomBytes(32).toString("base64url");
    const tokenHash = hashToken(rawToken);
    const expiresAt = new Date(
      Date.now() + input.expiresInHours * 60 * 60 * 1000
    ).toISOString();

    const { data, error } = await this.db.rpc("create_staff_invitation", {
      p_clinic_id: input.clinicId,
      p_email: input.email,
      p_role: input.role,
      p_token_hash: tokenHash,
      p_expires_at: expiresAt,
      p_actor_user_id: input.actorUserId,
      p_actor_aal: input.actorAal,
    });

    if (error) throw error;
    const res = data as Record<string, unknown>;
    if (!res.ok) return mapRpcError(res);

    return {
      ok: true,
      data: {
        invitationId: res.invitation_id as string,
        rawToken,
        email: res.email as string,
        role: res.role as string,
        expiresAt: res.expires_at as string,
      },
    };
  }
}
