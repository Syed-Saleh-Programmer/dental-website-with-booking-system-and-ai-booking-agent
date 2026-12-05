import { describe, expect, it } from "vitest";
import { computeAvailableSlots, computeHoldDeadline } from "../availability";
import type {
  AvailabilityRule,
  BookableService,
  ChairResource,
  ClinicConfig,
  ProviderSummary,
} from "../types";

const CLINIC_ID = "00000000-0000-4000-8000-000000000001";
const LOCATION_ID = "00000000-0000-4000-8000-000000000010";
const DR_FERRARI_ID = "00000000-0000-4000-8000-000000000101";
const HYGIENIST_ID = "00000000-0000-4000-8000-000000000102";
const CHAIR_1_ID = "00000000-0000-4000-8000-000000000201";
const CHAIR_2_ID = "00000000-0000-4000-8000-000000000202";

const baseClinic: ClinicConfig = {
  id: CLINIC_ID,
  slug: "culver-city",
  name: "Culver City Family Dental Center",
  timezone: "America/Los_Angeles",
  reviewHoldHours: 24,
  reviewCutoffMinutes: 120,
  bookingHorizonDays: 60,
  slotStepMinutes: 15,
  onlineBookingEnabled: true,
  aiSupportEnabled: true,
};

const routineService: BookableService = {
  id: "00000000-0000-4000-8000-000000000301",
  clinicId: CLINIC_ID,
  serviceKey: "routine-cleaning",
  name: "Routine Cleaning & Exam",
  category: "general",
  bookingMode: "auto_confirm",
  durationMinutes: 60,
  bufferMinutes: 15,
  minNoticeMinutes: 120,
  reviewHoldHoursOverride: null,
  requiresProvider: true,
  requiresChair: true,
  sanityServiceSlug: "general",
  isActive: true,
};

const specializedService: BookableService = {
  id: "00000000-0000-4000-8000-000000000304",
  clinicId: CLINIC_ID,
  serviceKey: "invisalign-consult",
  name: "Invisalign Clear Aligner Consultation",
  category: "cosmetic",
  bookingMode: "staff_review",
  durationMinutes: 45,
  bufferMinutes: 15,
  minNoticeMinutes: 1440,
  reviewHoldHoursOverride: null,
  requiresProvider: true,
  requiresChair: true,
  sanityServiceSlug: "cosmetic",
  isActive: true,
};

const providers: ProviderSummary[] = [
  {
    id: DR_FERRARI_ID,
    clinicId: CLINIC_ID,
    locationId: LOCATION_ID,
    slug: "dr-ferrari",
    displayName: "Dr. Cristiana Ferrari",
    credentials: "DDS",
    languages: ["en", "es", "pt"],
    serviceIds: [routineService.id, specializedService.id],
    isActive: true,
  },
  {
    id: HYGIENIST_ID,
    clinicId: CLINIC_ID,
    locationId: LOCATION_ID,
    slug: "maya-alvarez-rdh",
    displayName: "Maya Alvarez",
    credentials: "RDH",
    languages: ["en", "es"],
    serviceIds: [routineService.id],
    isActive: true,
  },
];

const chairs: ChairResource[] = [
  {
    id: CHAIR_1_ID,
    clinicId: CLINIC_ID,
    locationId: LOCATION_ID,
    code: "CHAIR-1",
    name: "Operatory 1",
    resourceType: "chair",
    isActive: true,
  },
  {
    id: CHAIR_2_ID,
    clinicId: CLINIC_ID,
    locationId: LOCATION_ID,
    code: "CHAIR-2",
    name: "Operatory 2",
    resourceType: "chair",
    isActive: true,
  },
];

const mondayRule: AvailabilityRule = {
  id: "rule-mon",
  clinicId: CLINIC_ID,
  locationId: LOCATION_ID,
  providerId: null,
  resourceId: null,
  dayOfWeek: 1, // Monday
  startLocalTime: "08:00:00",
  endLocalTime: "12:00:00",
  isActive: true,
};

describe("computeHoldDeadline", () => {
  it("picks the earlier of createdAt + holdHours and startsAt - cutoffMinutes", () => {
    const createdAt = new Date("2026-12-05T16:00:00.000Z");
    const farVisit = new Date("2026-12-10T18:00:00.000Z");
    expect(computeHoldDeadline(createdAt, farVisit, 24, 120).toISOString()).toBe(
      "2026-12-06T16:00:00.000Z"
    );

    const nearVisit = new Date("2026-12-06T01:00:00.000Z");
    expect(computeHoldDeadline(createdAt, nearVisit, 24, 120).toISOString()).toBe(
      "2026-12-05T23:00:00.000Z"
    );
  });
});

describe("computeAvailableSlots", () => {
  it("enforces clinic hours, duration, and notice period", () => {
    // Monday 2026-12-07 at 07:00 AM PST (15:00Z); 120m notice => earliest 09:00 AM PST (17:00Z)
    const now = new Date("2026-12-07T15:00:00.000Z");
    const slots = computeAvailableSlots({
      clinic: baseClinic,
      locationId: LOCATION_ID,
      service: routineService,
      providers,
      chairs,
      rules: [mondayRule],
      exceptions: [],
      reservations: [],
      fromDate: "2026-12-07",
      toDate: "2026-12-07",
      now,
    });

    expect(slots[0]?.localTimeLabel).toBe("9:00 AM");
    // Last 60m visit ending <= 12:00 PM starts at 11:00 AM
    expect(slots[slots.length - 1]?.localTimeLabel).toBe("11:00 AM");
  });

  it("blocks slots across provider and chair buffers, and ignores expired holds", () => {
    const now = new Date("2026-12-06T16:00:00.000Z");
    const slots = computeAvailableSlots({
      clinic: baseClinic,
      locationId: LOCATION_ID,
      service: routineService,
      providers,
      chairs,
      rules: [mondayRule],
      exceptions: [],
      reservations: [
        // Dr Ferrari busy 08:00-09:15 PST (16:00Z-17:15Z) in Chair 1
        {
          resourceKind: "provider",
          resourceId: DR_FERRARI_ID,
          startsAt: "2026-12-07T16:00:00.000Z",
          endsAt: "2026-12-07T17:15:00.000Z",
        },
        {
          resourceKind: "chair",
          resourceId: CHAIR_1_ID,
          startsAt: "2026-12-07T16:00:00.000Z",
          endsAt: "2026-12-07T17:15:00.000Z",
        },
        // Expired hold on Chair 2 should NOT block 08:00 AM
        {
          resourceKind: "chair",
          resourceId: CHAIR_2_ID,
          startsAt: "2026-12-07T16:00:00.000Z",
          endsAt: "2026-12-07T17:15:00.000Z",
          holdExpiresAt: "2026-12-06T15:00:00.000Z",
        },
      ],
      fromDate: "2026-12-07",
      toDate: "2026-12-07",
      now,
    });

    const eightAm = slots.find((s) => s.localTimeLabel === "8:00 AM");
    expect(eightAm).toBeDefined();
    // Only hygienist + Chair 2 are free at 08:00 AM
    expect(eightAm?.providerIds).toEqual([HYGIENIST_ID]);
    expect(eightAm?.chairCount).toBe(1);
  });

  it("blocks all slots during closures and exposes hold deadline on specialized services", () => {
    const now = new Date("2026-12-05T16:00:00.000Z");
    const slots = computeAvailableSlots({
      clinic: baseClinic,
      locationId: LOCATION_ID,
      service: specializedService,
      providers,
      chairs,
      rules: [mondayRule],
      exceptions: [
        {
          id: "ex-1",
          clinicId: CLINIC_ID,
          locationId: LOCATION_ID,
          providerId: null,
          resourceId: null,
          kind: "closure",
          startsAt: "2026-12-07T16:00:00.000Z",
          endsAt: "2026-12-07T18:00:00.000Z",
          reason: "Staff meeting",
        },
      ],
      reservations: [],
      fromDate: "2026-12-07",
      toDate: "2026-12-07",
      now,
    });

    expect(slots[0]?.localTimeLabel).toBe("10:00 AM");
    expect(slots[0]?.bookingMode).toBe("staff_review");
    expect(slots[0]?.estimatedHoldExpiresAt).toBe("2026-12-06T16:00:00.000Z");
  });

  it("returns no slots when online booking is paused", () => {
    const slots = computeAvailableSlots({
      clinic: { ...baseClinic, onlineBookingEnabled: false },
      locationId: LOCATION_ID,
      service: routineService,
      providers,
      chairs,
      rules: [mondayRule],
      exceptions: [],
      reservations: [],
      fromDate: "2026-12-07",
      toDate: "2026-12-07",
      now: new Date("2026-12-05T16:00:00.000Z"),
    });

    expect(slots).toEqual([]);
  });
});
