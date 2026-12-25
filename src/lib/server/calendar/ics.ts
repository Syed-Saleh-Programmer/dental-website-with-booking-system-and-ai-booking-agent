export interface IcsEventParams {
  uid: string;
  summary: string;
  description: string;
  location: string;
  startsAt: string;
  endsAt: string;
  status?: "CONFIRMED" | "CANCELLED" | "TENTATIVE";
  sequence?: number;
}

function formatIcsUtc(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) {
    throw new Error(`Invalid ICS timestamp: ${iso}`);
  }
  return d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
}

function escapeIcsText(value: string): string {
  return value
    .replaceAll("\\", "\\\\")
    .replaceAll("\r\n", "\\n")
    .replaceAll("\n", "\\n")
    .replaceAll(",", "\\,")
    .replaceAll(";", "\\;");
}

function renderVEvent(event: IcsEventParams, dtStamp: string): string {
  return [
    "BEGIN:VEVENT",
    `UID:${escapeIcsText(event.uid)}`,
    `DTSTAMP:${dtStamp}`,
    `DTSTART:${formatIcsUtc(event.startsAt)}`,
    `DTEND:${formatIcsUtc(event.endsAt)}`,
    `SUMMARY:${escapeIcsText(event.summary)}`,
    `DESCRIPTION:${escapeIcsText(event.description)}`,
    `LOCATION:${escapeIcsText(event.location)}`,
    `STATUS:${event.status ?? "CONFIRMED"}`,
    `SEQUENCE:${event.sequence ?? 0}`,
    "END:VEVENT",
  ].join("\r\n");
}

export function buildIcsCalendar(options: {
  calendarName: string;
  method?: "PUBLISH" | "REQUEST" | "CANCEL";
  events: IcsEventParams[];
}): string {
  const dtStamp = formatIcsUtc(new Date().toISOString());
  const method = options.method ?? "PUBLISH";
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Culver City Family Dental Center//Booking Platform//EN",
    "CALSCALE:GREGORIAN",
    `METHOD:${method}`,
    `X-WR-CALNAME:${escapeIcsText(options.calendarName)}`,
    ...options.events.map((event) => renderVEvent(event, dtStamp)),
    "END:VCALENDAR",
  ];
  return `${lines.join("\r\n")}\r\n`;
}

export function buildGoogleCalendarTemplateUrl(params: {
  title: string;
  startsAt: string;
  endsAt: string;
  location: string;
  details: string;
}): string {
  const query = new URLSearchParams({
    action: "TEMPLATE",
    text: params.title,
    dates: `${formatIcsUtc(params.startsAt)}/${formatIcsUtc(params.endsAt)}`,
    location: params.location,
    details: params.details,
  });
  return `https://calendar.google.com/calendar/render?${query.toString()}`;
}
