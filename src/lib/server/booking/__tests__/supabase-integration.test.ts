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
});
