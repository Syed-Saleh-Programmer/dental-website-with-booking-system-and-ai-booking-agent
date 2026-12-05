/**
 * DST-safe IANA timezone helpers using standard Intl.DateTimeFormat.
 * All clinic rules (hours, day-of-week) are evaluated in the clinic timezone
 * (e.g., America/Los_Angeles) and converted cleanly to UTC instants.
 */

const formatterCache = new Map<string, Intl.DateTimeFormat>();

function getFormatter(timeZone: string): Intl.DateTimeFormat {
  let fmt = formatterCache.get(timeZone);
  if (!fmt) {
    fmt = new Intl.DateTimeFormat("en-US", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23",
    });
    formatterCache.set(timeZone, fmt);
  }
  return fmt;
}

export interface LocalDateTimeParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
  localDate: string; // YYYY-MM-DD
  dayOfWeek: number; // 0 = Sun .. 6 = Sat
}

export function utcToLocalParts(date: Date, timeZone: string): LocalDateTimeParts {
  const parts = getFormatter(timeZone).formatToParts(date);
  const map: Record<string, string> = {};
  for (const part of parts) {
    if (part.type !== "literal") {
      map[part.type] = part.value;
    }
  }
  const year = Number(map.year);
  const month = Number(map.month);
  const day = Number(map.day);
  const hour = Number(map.hour) % 24;
  const minute = Number(map.minute);
  const second = Number(map.second);
  const localDate = `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  const dayOfWeek = new Date(Date.UTC(year, month - 1, day)).getUTCDay();

  return { year, month, day, hour, minute, second, localDate, dayOfWeek };
}

/**
 * Converts a clinic-local date (`YYYY-MM-DD`) and time (`HH:MM` or `HH:MM:SS`)
 * into an exact UTC Date, accounting for DST transitions in `timeZone`.
 *
 * Uses two-pass fixed-point offset resolution so spring-forward and fall-back
 * hours resolve to the exact wall-clock instant.
 */
export function localDateTimeToUtc(
  localDate: string,
  localTime: string,
  timeZone: string
): Date {
  const [yStr, mStr, dStr] = localDate.split("-");
  const [hhStr, mmStr, ssStr = "0"] = localTime.split(":");

  const year = Number(yStr);
  const month = Number(mStr);
  const day = Number(dStr);
  const hour = Number(hhStr);
  const minute = Number(mmStr);
  const second = Number(ssStr);

  const targetUtcAsIfLocal = Date.UTC(year, month - 1, day, hour, minute, second);

  // First guess: treat target wall-clock as UTC and measure zone offset there
  let guessMs = targetUtcAsIfLocal;
  for (let i = 0; i < 3; i++) {
    const parts = utcToLocalParts(new Date(guessMs), timeZone);
    const observedAsUtc = Date.UTC(
      parts.year,
      parts.month - 1,
      parts.day,
      parts.hour,
      parts.minute,
      parts.second
    );
    const diffMs = targetUtcAsIfLocal - observedAsUtc;
    if (diffMs === 0) break;
    guessMs += diffMs;
  }

  return new Date(guessMs);
}

export function addLocalDays(localDate: string, days: number): string {
  const [y, m, d] = localDate.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, "0")}-${String(dt.getUTCDate()).padStart(2, "0")}`;
}

export function getLocalDayOfWeek(localDate: string): number {
  const [y, m, d] = localDate.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

export function parseLocalTimeMinutes(localTime: string): number {
  const [hh, mm] = localTime.split(":").map(Number);
  return hh * 60 + mm;
}

export function formatLocalTimeLabel(date: Date, timeZone: string): string {
  return new Intl.DateTimeFormat("en-US", {
    timeZone,
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(date);
}
