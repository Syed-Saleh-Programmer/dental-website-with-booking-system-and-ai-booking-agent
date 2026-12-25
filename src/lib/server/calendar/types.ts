export type CalendarVendor = "google_calendar";

export interface CalendarEventInput {
  summary: string;
  description: string;
  location: string;
  startsAt: string; // ISO 8601 UTC
  endsAt: string; // ISO 8601 UTC
  timezone: string;
}

export interface CalendarBusyInterval {
  externalEventId: string;
  startsAt: string;
  endsAt: string;
  summary: string;
}

export interface CalendarTokenContext {
  connectionId: string;
  externalCalendarId: string;
  accessToken: string;
  refreshToken: string | null;
  tokenExpiresAt: string | null;
}

export interface CalendarProviderAdapter {
  readonly vendor: CalendarVendor;
  refreshAccessToken(refreshToken: string): Promise<{
    accessToken: string;
    expiresAt: string | null;
  }>;
  createEvent(
    ctx: CalendarTokenContext,
    input: CalendarEventInput
  ): Promise<{ externalEventId: string }>;
  updateEvent(
    ctx: CalendarTokenContext,
    externalEventId: string,
    input: CalendarEventInput
  ): Promise<void>;
  deleteEvent(ctx: CalendarTokenContext, externalEventId: string): Promise<void>;
  listBusyIntervals(
    ctx: CalendarTokenContext,
    timeMinIso: string,
    timeMaxIso: string
  ): Promise<CalendarBusyInterval[]>;
}
