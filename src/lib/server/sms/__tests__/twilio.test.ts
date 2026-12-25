import { describe, expect, it } from "vitest";
import { sanitizeAsciiSmsBody } from "../adapter";
import { renderClinicSmsTemplate } from "../../email/templates";

describe("SMS adapter & PHI-free templates", () => {
  it("strips non-ASCII characters and enforces 160-character limit", () => {
    const raw = "Olá! Seu horário é às 10:00 — " + "x".repeat(200);
    const cleaned = sanitizeAsciiSmsBody(raw, 160);
    expect(cleaned.length).toBeLessThanOrEqual(160);
    expect(/^[\x20-\x7E]+$/.test(cleaned)).toBe(true);
  });

  it("renders reminder SMS with management link and zero clinical details", () => {
    const sms = renderClinicSmsTemplate({
      templateKey: "booking_reminder",
      clinicShortName: "Dr. Ferrari Dental",
      clinicPhone: "(310) 642-5999",
      siteUrl: "https://drcrisferrari.com",
      payload: {
        reference_code: "CC-9876",
        starts_at: "2026-12-10T17:00:00.000Z",
        timezone: "America/Los_Angeles",
      },
    });

    expect(sms.length).toBeLessThanOrEqual(160);
    expect(sms).toContain("Dr. Ferrari Dental");
    expect(sms).toContain("/booking/manage?ref=CC-9876");
  });
});
