import { describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { BookingService } from "../service";

const CLINIC_ID = "00000000-0000-4000-8000-000000000001";
const LOCATION_ID = "00000000-0000-4000-8000-000000000010";
const SERVICE_ID = "00000000-0000-4000-8000-000000000301";
const APPOINTMENT_ID = "00000000-0000-4000-8000-000000000901";
const USER_ID = "00000000-0000-4000-8000-000000000801";

function createMockSupabase(rpcImpl: (fn: string, args: Record<string, unknown>) => unknown): SupabaseClient {
  return {
    rpc: vi.fn(async (fn: string, args: Record<string, unknown>) => ({
      data: rpcImpl(fn, args),
      error: null,
    })),
  } as unknown as SupabaseClient;
}

describe("BookingService command contracts", () => {
  it("normalizes contact inputs and forwards deterministic request hash on createBookingOrRequest", async () => {
    let capturedArgs: Record<string, unknown> = {};
    const db = createMockSupabase((_fn, args) => {
      capturedArgs = args;
      return {
        ok: true,
        appointment_id: APPOINTMENT_ID,
        reference_code: "CCF-ABC123",
        status: "confirmed",
        booking_mode: "auto_confirm",
        starts_at: "2026-12-10T17:00:00.000Z",
        ends_at: "2026-12-10T18:00:00.000Z",
        occupied_until: "2026-12-10T18:15:00.000Z",
        timezone: "America/Los_Angeles",
        provider_id: "00000000-0000-4000-8000-000000000101",
        chair_id: "00000000-0000-4000-8000-000000000201",
        patient_id: "00000000-0000-4000-8000-000000000401",
        hold_expires_at: null,
      };
    });

    const svc = new BookingService(db);
    const res = await svc.createBookingOrRequest({
      clinicId: CLINIC_ID,
      locationId: LOCATION_ID,
      serviceId: SERVICE_ID,
      startsAt: "2026-12-10T17:00:00.000Z",
      source: "website",
      idempotencyKey: "req-12345678",
      patient: {
        firstName: "Elena",
        lastName: "Vance",
        email: "  ELENA.Vance@Example.Invalid ",
        phone: "(310) 555-0101",
        preferredLanguage: "en",
      },
    });

    expect(res.ok).toBe(true);
    expect(capturedArgs.p_patient_email).toBe("elena.vance@example.invalid");
    expect(capturedArgs.p_patient_phone).toBe("+13105550101");
    expect(typeof capturedArgs.p_request_hash).toBe("string");
    expect((capturedArgs.p_request_hash as string).length).toBe(64);
  });

  it("maps HOLD_EXPIRED and SLOT_CONFLICT structured RPC failures cleanly", async () => {
    const db = createMockSupabase((fn) => {
      if (fn === "approve_booking_hold") {
        return {
          ok: false,
          code: "HOLD_EXPIRED",
          message: "Hold has expired and the slot was released.",
        };
      }
      return {
        ok: false,
        code: "SLOT_CONFLICT",
        message: "Target slot conflicts with another booking.",
      };
    });

    const svc = new BookingService(db);

    const approve = await svc.approveHold({
      clinicId: CLINIC_ID,
      appointmentId: APPOINTMENT_ID,
      actorUserId: USER_ID,
      idempotencyKey: "approve-12345678",
      decisionReason: "Approved",
    });
    expect(approve.ok).toBe(false);
    if (!approve.ok) expect(approve.code).toBe("HOLD_EXPIRED");

    const reschedule = await svc.rescheduleAppointment({
      clinicId: CLINIC_ID,
      appointmentId: APPOINTMENT_ID,
      expectedVersion: 1,
      newStartsAt: "2026-12-11T17:00:00.000Z",
      actorType: "staff",
      actorUserId: USER_ID,
    });
    expect(reschedule.ok).toBe(false);
    if (!reschedule.ok) expect(reschedule.code).toBe("SLOT_CONFLICT");
  });

  it("hashes staff invite tokens before calling RPC and returns raw token only to caller", async () => {
    let capturedHash = "";
    const db = createMockSupabase((_fn, args) => {
      capturedHash = args.p_token_hash as string;
      return {
        ok: true,
        invitation_id: "00000000-0000-4000-8000-000000000701",
        email: "new.staff@example.invalid",
        role: "staff",
        expires_at: "2026-12-08T12:00:00.000Z",
      };
    });

    const svc = new BookingService(db);
    const invite = await svc.inviteStaff({
      clinicId: CLINIC_ID,
      email: "new.staff@example.invalid",
      role: "staff",
      actorUserId: USER_ID,
      actorAal: "aal2",
    });

    expect(invite.ok).toBe(true);
    if (invite.ok) {
      expect(invite.data.rawToken.length).toBeGreaterThan(20);
      expect(capturedHash).toMatch(/^[a-f0-9]{64}$/);
      expect(capturedHash).not.toBe(invite.data.rawToken);
    }
  });
});
