import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import {
  drainNotificationJobs,
  shouldCancelScheduledNotification,
} from "../outbox";
import { renderClinicEmailTemplate } from "../templates";

describe("notification outbox and templates", () => {
  it("cancels scheduled reminders when appointment is cancelled or superseded", () => {
    expect(
      shouldCancelScheduledNotification({
        templateKey: "booking_reminder",
        jobAppointmentVersion: 1,
        appointmentStatus: "cancelled",
        appointmentVersion: 2,
      })
    ).toBe(true);

    expect(
      shouldCancelScheduledNotification({
        templateKey: "booking_reminder",
        jobAppointmentVersion: 1,
        appointmentStatus: "confirmed",
        appointmentVersion: 2,
      })
    ).toBe(true);

    expect(
      shouldCancelScheduledNotification({
        templateKey: "booking_reminder",
        jobAppointmentVersion: 2,
        appointmentStatus: "confirmed",
        appointmentVersion: 2,
      })
    ).toBe(false);

    expect(
      shouldCancelScheduledNotification({
        templateKey: "booking_cancelled",
        jobAppointmentVersion: 2,
        appointmentStatus: "cancelled",
        appointmentVersion: 2,
      })
    ).toBe(false);
  });

  it("renders minimal clinic appointment and invitation emails", () => {
    const confirmed = renderClinicEmailTemplate({
      templateKey: "booking_confirmed",
      clinicName: "Culver City Family Dental Center",
      clinicPhone: "(310) 642-5999",
      siteUrl: "https://drcrisferrari.com",
      payload: {
        reference_code: "CCF-8F3K2A",
        starts_at: "2026-12-10T17:00:00Z",
        timezone: "America/Los_Angeles",
      },
    });
    expect(confirmed.subject).toContain("CCF-8F3K2A");
    expect(confirmed.text).toContain("/booking/manage?ref=CCF-8F3K2A");
    expect(confirmed.html).toContain("Culver City Family Dental Center");

    const invite = renderClinicEmailTemplate({
      templateKey: "staff_invitation",
      clinicName: "Culver City Family Dental Center",
      clinicPhone: "(310) 642-5999",
      siteUrl: "https://drcrisferrari.com",
      payload: {
        role: "manager",
        inviteUrl: "https://drcrisferrari.com/staff/invite?token=abc123",
      },
    });
    expect(invite.subject).toContain("Staff Portal");
    expect(invite.text).toContain("manager");
    expect(invite.html).toContain("/staff/invite?token=abc123");
  });

  it("skips draining cleanly when RESEND_API_KEY is unset", async () => {
    const prev = process.env.RESEND_API_KEY;
    delete process.env.RESEND_API_KEY;
    try {
      const result = await drainNotificationJobs({} as never);
      expect(result.skipped).toBe(true);
      expect(result.processed).toBe(0);
    } finally {
      if (prev !== undefined) process.env.RESEND_API_KEY = prev;
    }
  });
});
