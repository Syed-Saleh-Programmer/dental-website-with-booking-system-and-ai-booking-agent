import { describe, expect, it } from "vitest";
import {
  CreateBookingInputSchema,
  hashPayload,
  normalizeEmail,
  normalizePhoneE164,
} from "../validation";

describe("booking validation and request fingerprinting", () => {
  it("normalizes emails and US phone numbers consistently", () => {
    expect(normalizeEmail("  Jane.Doe@Example.Invalid ")).toBe("jane.doe@example.invalid");
    expect(normalizePhoneE164("(310) 555-0199")).toBe("+13105550199");
    expect(normalizePhoneE164("1-310-555-0199")).toBe("+13105550199");
    expect(normalizePhoneE164("123")).toBeNull();
  });

  it("produces order-independent canonical hashes including nested fields", () => {
    const a = hashPayload({
      clinicId: "c1",
      patient: { firstName: "Elena", lastName: "Vance" },
    });
    const b = hashPayload({
      patient: { lastName: "Vance", firstName: "Elena" },
      clinicId: "c1",
    });
    const c = hashPayload({
      clinicId: "c1",
      patient: { firstName: "Marco", lastName: "Vance" },
    });

    expect(a).toBe(b);
    expect(a).not.toBe(c);
  });

  it("rejects booking payloads missing both email and phone", () => {
    const result = CreateBookingInputSchema.safeParse({
      clinicId: "00000000-0000-4000-8000-000000000001",
      locationId: "00000000-0000-4000-8000-000000000010",
      serviceId: "00000000-0000-4000-8000-000000000301",
      startsAt: "2026-12-07T17:00:00.000Z",
      source: "website",
      idempotencyKey: "test-idem-key-1234",
      patient: {
        firstName: "Elena",
        lastName: "Vance",
        email: "",
        phone: "",
      },
    });
    expect(result.success).toBe(false);
  });
});
