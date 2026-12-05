import { describe, expect, it } from "vitest";
import {
  addLocalDays,
  formatLocalTimeLabel,
  getLocalDayOfWeek,
  localDateTimeToUtc,
  utcToLocalParts,
} from "../timezone";

describe("timezone helpers (America/Los_Angeles DST transitions)", () => {
  const tz = "America/Los_Angeles";

  it("maps standard time (PST = UTC-8) accurately", () => {
    const dt = localDateTimeToUtc("2026-03-07", "08:00:00", tz);
    expect(dt.toISOString()).toBe("2026-03-07T16:00:00.000Z");
    expect(formatLocalTimeLabel(dt, tz)).toBe("8:00 AM");
  });

  it("maps spring-forward DST day (2026-03-08, PDT = UTC-7) without off-by-one drift", () => {
    const dt = localDateTimeToUtc("2026-03-08", "08:00:00", tz);
    expect(dt.toISOString()).toBe("2026-03-08T15:00:00.000Z");
    const parts = utcToLocalParts(dt, tz);
    expect(parts.localDate).toBe("2026-03-08");
    expect(parts.hour).toBe(8);
    expect(parts.minute).toBe(0);
  });

  it("maps fall-back DST day (2026-11-01, PST = UTC-8) accurately", () => {
    const before = localDateTimeToUtc("2026-10-31", "08:00:00", tz);
    const after = localDateTimeToUtc("2026-11-01", "08:00:00", tz);
    expect(before.toISOString()).toBe("2026-10-31T15:00:00.000Z");
    expect(after.toISOString()).toBe("2026-11-01T16:00:00.000Z");
  });

  it("advances local dates and computes day-of-week cleanly", () => {
    expect(addLocalDays("2026-12-05", 2)).toBe("2026-12-07");
    expect(getLocalDayOfWeek("2026-12-07")).toBe(1); // Monday
  });
});
