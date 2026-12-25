import type {
  CalendarBusyInterval,
  CalendarEventInput,
  CalendarProviderAdapter,
  CalendarTokenContext,
} from "./types";

const GOOGLE_TOKEN_ENDPOINT = "https://oauth2.googleapis.com/token";
const GOOGLE_CALENDAR_API = "https://www.googleapis.com/calendar/v3";

export class GoogleCalendarAdapter implements CalendarProviderAdapter {
  readonly vendor = "google_calendar" as const;

  async refreshAccessToken(refreshToken: string): Promise<{
    accessToken: string;
    expiresAt: string | null;
  }> {
    const clientId = process.env.GOOGLE_CLIENT_ID;
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
    if (!clientId || !clientSecret) {
      throw new Error("Google OAuth client credentials are not configured.");
    }

    const res = await fetch(GOOGLE_TOKEN_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        refresh_token: refreshToken,
        grant_type: "refresh_token",
      }),
    });

    const data = (await res.json()) as {
      access_token?: string;
      expires_in?: number;
      error?: string;
      error_description?: string;
    };

    if (!res.ok || !data.access_token) {
      throw new Error(
        data.error_description || data.error || "Failed to refresh Google token."
      );
    }

    const expiresAt = data.expires_in
      ? new Date(Date.now() + data.expires_in * 1000).toISOString()
      : null;

    return { accessToken: data.access_token, expiresAt };
  }

  async createEvent(
    ctx: CalendarTokenContext,
    input: CalendarEventInput
  ): Promise<{ externalEventId: string }> {
    const res = await fetch(
      `${GOOGLE_CALENDAR_API}/calendars/${encodeURIComponent(ctx.externalCalendarId)}/events`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${ctx.accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          summary: input.summary,
          description: input.description,
          location: input.location,
          start: { dateTime: input.startsAt, timeZone: input.timezone },
          end: { dateTime: input.endsAt, timeZone: input.timezone },
        }),
      }
    );

    const data = (await res.json()) as { id?: string; error?: { message?: string } };
    if (!res.ok || !data.id) {
      throw new Error(data.error?.message || "Failed to create Google Calendar event.");
    }
    return { externalEventId: data.id };
  }

  async updateEvent(
    ctx: CalendarTokenContext,
    externalEventId: string,
    input: CalendarEventInput
  ): Promise<void> {
    const res = await fetch(
      `${GOOGLE_CALENDAR_API}/calendars/${encodeURIComponent(
        ctx.externalCalendarId
      )}/events/${encodeURIComponent(externalEventId)}`,
      {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${ctx.accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          summary: input.summary,
          description: input.description,
          location: input.location,
          start: { dateTime: input.startsAt, timeZone: input.timezone },
          end: { dateTime: input.endsAt, timeZone: input.timezone },
        }),
      }
    );

    if (!res.ok) {
      const data = (await res.json().catch(() => ({}))) as {
        error?: { message?: string };
      };
      throw new Error(data.error?.message || "Failed to update Google Calendar event.");
    }
  }

  async deleteEvent(
    ctx: CalendarTokenContext,
    externalEventId: string
  ): Promise<void> {
    const res = await fetch(
      `${GOOGLE_CALENDAR_API}/calendars/${encodeURIComponent(
        ctx.externalCalendarId
      )}/events/${encodeURIComponent(externalEventId)}`,
      {
        method: "DELETE",
        headers: { Authorization: `Bearer ${ctx.accessToken}` },
      }
    );

    if (!res.ok && res.status !== 404 && res.status !== 410) {
      const data = (await res.json().catch(() => ({}))) as {
        error?: { message?: string };
      };
      throw new Error(data.error?.message || "Failed to delete Google Calendar event.");
    }
  }

  async listBusyIntervals(
    ctx: CalendarTokenContext,
    timeMinIso: string,
    timeMaxIso: string
  ): Promise<CalendarBusyInterval[]> {
    const params = new URLSearchParams({
      timeMin: timeMinIso,
      timeMax: timeMaxIso,
      singleEvents: "true",
      orderBy: "startTime",
      maxResults: "250",
    });

    const res = await fetch(
      `${GOOGLE_CALENDAR_API}/calendars/${encodeURIComponent(
        ctx.externalCalendarId
      )}/events?${params.toString()}`,
      {
        headers: { Authorization: `Bearer ${ctx.accessToken}` },
      }
    );

    const data = (await res.json()) as {
      items?: Array<{
        id?: string;
        status?: string;
        transparency?: string;
        summary?: string;
        start?: { dateTime?: string; date?: string };
        end?: { dateTime?: string; date?: string };
      }>;
      error?: { message?: string };
    };

    if (!res.ok) {
      throw new Error(data.error?.message || "Failed to read Google Calendar events.");
    }

    const intervals: CalendarBusyInterval[] = [];
    for (const item of data.items ?? []) {
      if (!item.id || item.status === "cancelled" || item.transparency === "transparent") {
        continue;
      }
      const startIso = item.start?.dateTime || (item.start?.date ? `${item.start.date}T00:00:00Z` : null);
      const endIso = item.end?.dateTime || (item.end?.date ? `${item.end.date}T23:59:59Z` : null);
      if (!startIso || !endIso) continue;
      if (new Date(endIso) <= new Date(startIso)) continue;

      intervals.push({
        externalEventId: item.id,
        startsAt: new Date(startIso).toISOString(),
        endsAt: new Date(endIso).toISOString(),
        summary: "External Calendar Busy",
      });
    }

    return intervals;
  }
}
