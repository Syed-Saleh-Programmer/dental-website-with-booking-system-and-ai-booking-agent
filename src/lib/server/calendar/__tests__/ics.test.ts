import { describe, expect, it } from "vitest";
import { buildGoogleCalendarTemplateUrl, buildIcsCalendar } from "../ics";

describe("calendar ICS & template links", () => {
  it("generates a valid RFC-5545 VCALENDAR invite with escaped text", () => {
    const ics = buildIcsCalendar({
      calendarName: "Culver City Family Dental Center",
      method: "REQUEST",
      events: [
        {
          uid: "appt-123@drcrisferrari.com",
          summary: "Dental Cleaning, Exam; Dr. Ferrari",
          description: "Line 1\nLine 2",
          location: "5859 Uplander Way, Culver City, CA 90230",
          startsAt: "2026-12-10T17:00:00.000Z",
          endsAt: "2026-12-10T18:00:00.000Z",
          status: "CONFIRMED",
          sequence: 2,
        },
      ],
    });

    expect(ics).toContain("BEGIN:VCALENDAR");
    expect(ics).toContain("METHOD:REQUEST");
    expect(ics).toContain("DTSTART:20261210T170000Z");
    expect(ics).toContain("DTEND:20261210T180000Z");
    expect(ics).toContain("SUMMARY:Dental Cleaning\\, Exam\\; Dr. Ferrari");
    expect(ics).toContain("DESCRIPTION:Line 1\\nLine 2");
    expect(ics).toContain("SEQUENCE:2");
    expect(ics).toContain("END:VCALENDAR");
  });

  it("builds a valid Google Calendar template URL", () => {
    const url = buildGoogleCalendarTemplateUrl({
      title: "Routine Cleaning",
      startsAt: "2026-12-10T17:00:00.000Z",
      endsAt: "2026-12-10T18:00:00.000Z",
      location: "5859 Uplander Way, Culver City, CA",
      details: "Ref: CC-1234",
    });

    expect(url).toContain("https://calendar.google.com/calendar/render");
    expect(url).toContain("dates=20261210T170000Z%2F20261210T180000Z");
  });
});
