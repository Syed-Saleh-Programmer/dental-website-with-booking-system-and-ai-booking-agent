import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { describe, expect, it } from "vitest";
import { BookingService } from "../service";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const hasLiveSupabase = Boolean(SUPABASE_URL && SERVICE_ROLE_KEY);

const CLINIC_ID = "00000000-0000-4000-8000-000000000001";
const LOCATION_ID = "00000000-0000-4000-8000-000000000010";
const DR_FERRARI_ID = "00000000-0000-4000-8000-000000000101";
const CHAIR_1_ID = "00000000-0000-4000-8000-000000000201";
const ROUTINE_SERVICE_ID = "00000000-0000-4000-8000-000000000301";
const INVISALIGN_SERVICE_ID = "00000000-0000-4000-8000-000000000304";

describe.skipIf(!hasLiveSupabase)("Supabase booking transaction integration", () => {
  const db = hasLiveSupabase
    ? createClient(SUPABASE_URL!, SERVICE_ROLE_KEY!, {
        auth: { persistSession: false, autoRefreshToken: false },
      })
    : (null as never);
  const service = new BookingService(db);

  it("prevents simultaneous double-booking for the same provider and chair", async () => {
    const slotIso = "2026-12-14T17:00:00.000Z"; // Monday 9:00 AM PST
    const [a, b] = await Promise.all([
      service.createBookingOrRequest({
        clinicId: CLINIC_ID,
        locationId: LOCATION_ID,
        serviceId: ROUTINE_SERVICE_ID,
        startsAt: slotIso,
        source: "website",
        idempotencyKey: `race-a-${randomUUID()}`,
        providerId: DR_FERRARI_ID,
        chairId: CHAIR_1_ID,
        bypassNotice: true,
        patient: {
          firstName: "SynthOne",
          lastName: "Patient",
          email: `synth1.${Date.now()}@example.invalid`,
          preferredLanguage: "en",
        },
      }),
      service.createBookingOrRequest({
        clinicId: CLINIC_ID,
        locationId: LOCATION_ID,
        serviceId: ROUTINE_SERVICE_ID,
        startsAt: slotIso,
        source: "website",
        idempotencyKey: `race-b-${randomUUID()}`,
        providerId: DR_FERRARI_ID,
        chairId: CHAIR_1_ID,
        bypassNotice: true,
        patient: {
          firstName: "SynthTwo",
          lastName: "Patient",
          email: `synth2.${Date.now()}@example.invalid`,
          preferredLanguage: "en",
        },
      }),
    ]);

    const outcomes = [a, b];
    expect(outcomes.filter((r) => r.ok)).toHaveLength(1);
    const failed = outcomes.find((r) => !r.ok);
    expect(failed && !failed.ok ? failed.code : null).toBe("SLOT_CONFLICT");

    const winner = outcomes.find((r) => r.ok);
    if (winner?.ok) {
      await service.cancelAppointment({
        clinicId: CLINIC_ID,
        appointmentId: winner.data.appointmentId,
        expectedVersion: 1,
        actorType: "system",
        reason: "Integration test cleanup",
      });
    }
  });

  it("supports idempotent retries and rejects mismatched payloads on the same key", async () => {
    const idemKey = `idem-${randomUUID()}`;
    const first = await service.createBookingOrRequest({
      clinicId: CLINIC_ID,
      locationId: LOCATION_ID,
      serviceId: INVISALIGN_SERVICE_ID,
      startsAt: "2026-12-15T18:00:00.000Z",
      source: "website",
      idempotencyKey: idemKey,
      bypassNotice: true,
      patient: {
        firstName: "Idem",
        lastName: "Tester",
        email: `idem.${Date.now()}@example.invalid`,
        preferredLanguage: "en",
      },
    });
    expect(first.ok).toBe(true);

    const retry = await service.createBookingOrRequest({
      clinicId: CLINIC_ID,
      locationId: LOCATION_ID,
      serviceId: INVISALIGN_SERVICE_ID,
      startsAt: "2026-12-15T18:00:00.000Z",
      source: "website",
      idempotencyKey: idemKey,
      bypassNotice: true,
      patient: {
        firstName: "Idem",
        lastName: "Tester",
        email: first.ok ? `idem.${Date.now()}@example.invalid` : "",
        preferredLanguage: "en",
      },
    });
    expect(retry.ok).toBe(false);
    if (!retry.ok) {
      expect(retry.code).toBe("IDEMPOTENCY_CONFLICT");
    }

    if (first.ok) {
      await service.cancelAppointment({
        clinicId: CLINIC_ID,
        appointmentId: first.data.appointmentId,
        expectedVersion: 1,
        actorType: "system",
        reason: "Integration test cleanup",
      });
    }
  });

  it("schedules 24h/2h reminders on confirmation and cancels them on cancellation", async () => {
    const futureStart = new Date(Date.now() + 72 * 60 * 60 * 1000);
    futureStart.setUTCMinutes(0, 0, 0);
    const created = await service.createBookingOrRequest({
      clinicId: CLINIC_ID,
      locationId: LOCATION_ID,
      serviceId: ROUTINE_SERVICE_ID,
      startsAt: futureStart.toISOString(),
      source: "website",
      idempotencyKey: `rem-${randomUUID()}`,
      bypassNotice: true,
      patient: {
        firstName: "Reminder",
        lastName: "Tester",
        email: `rem.${Date.now()}@example.invalid`,
        preferredLanguage: "en",
      },
    });
    expect(created.ok).toBe(true);
    if (!created.ok) return;

    const { data: remindersBefore } = await db
      .from("notification_jobs")
      .select("id, template_key, status")
      .eq("clinic_id", CLINIC_ID)
      .eq("appointment_id", created.data.appointmentId)
      .eq("template_key", "booking_reminder");

    expect(remindersBefore?.length).toBe(2);
    expect(remindersBefore?.every((r) => r.status === "pending")).toBe(true);

    await service.cancelAppointment({
      clinicId: CLINIC_ID,
      appointmentId: created.data.appointmentId,
      expectedVersion: 1,
      actorType: "system",
      reason: "Reminder cleanup test",
    });

    const { data: remindersAfter } = await db
      .from("notification_jobs")
      .select("id, status")
      .eq("clinic_id", CLINIC_ID)
      .eq("appointment_id", created.data.appointmentId)
      .eq("template_key", "booking_reminder");

    expect(remindersAfter?.every((r) => r.status === "cancelled")).toBe(true);
  });

  it("stores knowledge files in Storage and queries pgvector match_clinic_knowledge", async () => {
    const testPath = `${CLINIC_ID}/test-${randomUUID()}.txt`;
    const uploadRes = await db.storage
      .from("clinic-knowledge-files")
      .upload(testPath, Buffer.from("Porcelain veneers financing via CareCredit and Cherry.", "utf8"), {
        contentType: "text/plain",
      });
    expect(uploadRes.error).toBeNull();

    const zeroVec = JSON.stringify(Array.from({ length: 1536 }, () => 0.01));
    const rpcRes = await db.rpc("match_clinic_knowledge", {
      p_clinic_id: CLINIC_ID,
      p_locale: "en",
      p_query_text: "veneers financing",
      p_query_embedding: zeroVec,
      p_match_count: 3,
      p_min_similarity: 0.0,
    });
    expect(rpcRes.error).toBeNull();

    await db.storage.from("clinic-knowledge-files").remove([testPath]);
  });
});
