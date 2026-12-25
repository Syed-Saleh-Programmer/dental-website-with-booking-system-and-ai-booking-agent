import type { SupabaseClient } from "@supabase/supabase-js";
import { decryptSecret, encryptSecret } from "./crypto";
import { GoogleCalendarAdapter } from "./google-calendar-adapter";
import type {
  CalendarProviderAdapter,
  CalendarTokenContext,
  CalendarVendor,
} from "./types";

const CALENDAR_ADAPTERS: Record<CalendarVendor, CalendarProviderAdapter> = {
  google_calendar: new GoogleCalendarAdapter(),
};

export function getCalendarAdapter(vendor: string): CalendarProviderAdapter | null {
  if (vendor in CALENDAR_ADAPTERS) {
    return CALENDAR_ADAPTERS[vendor as CalendarVendor];
  }
  return null;
}

async function resolveConnectionTokenContext(
  db: SupabaseClient,
  connection: {
    id: string;
    vendor: string;
    external_resource_id: string;
    access_token_enc: string;
    refresh_token_enc: string | null;
    token_expires_at: string | null;
  },
  adapter: CalendarProviderAdapter
): Promise<CalendarTokenContext> {
  let accessToken = decryptSecret(connection.access_token_enc);
  const refreshToken = connection.refresh_token_enc
    ? decryptSecret(connection.refresh_token_enc)
    : null;
  let expiresAt = connection.token_expires_at;

  const expiresSoon =
    expiresAt !== null && Date.parse(expiresAt) <= Date.now() + 90_000;

  if (expiresSoon && refreshToken) {
    const refreshed = await adapter.refreshAccessToken(refreshToken);
    accessToken = refreshed.accessToken;
    expiresAt = refreshed.expiresAt;

    await db
      .from("integration_connections")
      .update({
        access_token_enc: encryptSecret(accessToken),
        token_expires_at: expiresAt,
      })
      .eq("id", connection.id);
  }

  return {
    connectionId: connection.id,
    externalCalendarId: connection.external_resource_id || "primary",
    accessToken,
    refreshToken,
    tokenExpiresAt: expiresAt,
  };
}

/**
 * Syncs an appointment state (confirm / reschedule / cancel / decline) to all
 * active external calendar connections for the clinic/provider using PHI-minimized titles.
 */
export async function syncAppointmentToCalendar(
  db: SupabaseClient,
  clinicId: string,
  appointmentId: string
): Promise<{ synced: number; errors: string[] }> {
  const { data: appt } = await db
    .from("appointments")
    .select(
      "id, clinic_id, provider_id, reference_code, status, starts_at, ends_at, timezone, version, services(name), clinics(name, address_line1, city, state, postal_code, calendar_provider)"
    )
    .eq("clinic_id", clinicId)
    .eq("id", appointmentId)
    .maybeSingle();

  if (!appt) return { synced: 0, errors: [] };

  const clinicMeta = appt.clinics as unknown as {
    name?: string;
    address_line1?: string;
    city?: string;
    state?: string;
    postal_code?: string;
    calendar_provider?: string;
  } | null;

  if (clinicMeta?.calendar_provider === "none") {
    return { synced: 0, errors: [] };
  }

  const { data: connections } = await db
    .from("integration_connections")
    .select("*")
    .eq("clinic_id", clinicId)
    .eq("category", "calendar")
    .eq("is_active", true);

  if (!connections || connections.length === 0) {
    return { synced: 0, errors: [] };
  }

  const serviceName =
    (appt.services as unknown as { name?: string } | null)?.name ?? "Dental Visit";
  const location = clinicMeta
    ? `${clinicMeta.address_line1 ?? ""}, ${clinicMeta.city ?? ""}, ${clinicMeta.state ?? ""} ${clinicMeta.postal_code ?? ""}`.trim()
    : "5859 Uplander Way, Culver City, CA 90230";

  const isActiveVisit = appt.status === "confirmed" || appt.status === "requested";
  const prefix = appt.status === "requested" ? "Hold Request" : "Booked Visit";

  let synced = 0;
  const errors: string[] = [];

  for (const conn of connections) {
    if (conn.provider_id && conn.provider_id !== appt.provider_id) continue;
    const adapter = getCalendarAdapter(conn.vendor);
    if (!adapter) continue;

    try {
      const ctx = await resolveConnectionTokenContext(db, conn, adapter);
      const { data: mapping } = await db
        .from("calendar_event_mappings")
        .select("*")
        .eq("connection_id", conn.id)
        .eq("appointment_id", appt.id)
        .maybeSingle();

      const eventPayload = {
        summary: `${prefix}: ${serviceName} (${appt.reference_code})`,
        description: `Clinic Reference: ${appt.reference_code}\nStatus: ${appt.status}\nManage in Staff Portal.`,
        location,
        startsAt: appt.starts_at,
        endsAt: appt.ends_at,
        timezone: appt.timezone,
      };

      if (!isActiveVisit) {
        if (mapping) {
          await adapter.deleteEvent(ctx, mapping.external_event_id);
          await db.from("calendar_event_mappings").delete().eq("id", mapping.id);
          synced += 1;
        }
        continue;
      }

      if (mapping) {
        await adapter.updateEvent(ctx, mapping.external_event_id, eventPayload);
        await db
          .from("calendar_event_mappings")
          .update({ last_synced_version: appt.version })
          .eq("id", mapping.id);
      } else {
        const created = await adapter.createEvent(ctx, eventPayload);
        await db.from("calendar_event_mappings").insert({
          clinic_id: clinicId,
          connection_id: conn.id,
          appointment_id: appt.id,
          external_event_id: created.externalEventId,
          last_synced_version: appt.version,
        });
      }

      await db
        .from("integration_connections")
        .update({ last_synced_at: new Date().toISOString(), last_error: null })
        .eq("id", conn.id);
      synced += 1;
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Calendar sync error";
      errors.push(msg);
      await db
        .from("integration_connections")
        .update({ last_error: msg })
        .eq("id", conn.id);
    }
  }

  return { synced, errors };
}

/**
 * Pulls external busy intervals from all active two-way calendar connections into
 * `calendar_busy_blocks`, excluding events that originated from our own bookings.
 */
export async function pullCalendarBusyBlocks(
  db: SupabaseClient,
  clinicId: string,
  horizonDays = 60
): Promise<{ connectionsSynced: number; blocksStored: number; errors: string[] }> {
  const { data: connections } = await db
    .from("integration_connections")
    .select("*")
    .eq("clinic_id", clinicId)
    .eq("category", "calendar")
    .eq("is_active", true)
    .eq("sync_direction", "two_way");

  if (!connections || connections.length === 0) {
    return { connectionsSynced: 0, blocksStored: 0, errors: [] };
  }

  const now = new Date();
  const timeMin = now.toISOString();
  const timeMax = new Date(
    now.getTime() + horizonDays * 24 * 60 * 60 * 1000
  ).toISOString();

  let connectionsSynced = 0;
  let blocksStored = 0;
  const errors: string[] = [];

  for (const conn of connections) {
    const adapter = getCalendarAdapter(conn.vendor);
    if (!adapter) continue;

    try {
      const ctx = await resolveConnectionTokenContext(db, conn, adapter);
      const intervals = await adapter.listBusyIntervals(ctx, timeMin, timeMax);

      const { data: ownMappings } = await db
        .from("calendar_event_mappings")
        .select("external_event_id")
        .eq("connection_id", conn.id);

      const ownEventIds = new Set(
        (ownMappings ?? []).map((m) => m.external_event_id as string)
      );

      const externalBlocks = intervals.filter(
        (item) => !ownEventIds.has(item.externalEventId)
      );

      await db
        .from("calendar_busy_blocks")
        .delete()
        .eq("connection_id", conn.id);

      if (externalBlocks.length > 0) {
        const rows = externalBlocks.map((item) => ({
          clinic_id: clinicId,
          connection_id: conn.id,
          provider_id: conn.provider_id,
          external_event_id: item.externalEventId,
          starts_at: item.startsAt,
          ends_at: item.endsAt,
          summary_label: item.summary,
        }));
        const { error: insertErr } = await db
          .from("calendar_busy_blocks")
          .insert(rows);
        if (insertErr) throw insertErr;
        blocksStored += rows.length;
      }

      await db
        .from("integration_connections")
        .update({ last_synced_at: new Date().toISOString(), last_error: null })
        .eq("id", conn.id);
      connectionsSynced += 1;
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to pull busy blocks";
      errors.push(msg);
      await db
        .from("integration_connections")
        .update({ last_error: msg })
        .eq("id", conn.id);
    }
  }

  return { connectionsSynced, blocksStored, errors };
}
