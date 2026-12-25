"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, RefreshCw } from "lucide-react";
import { StatusBadge } from "./StaffBadges";

export interface CalendarAppointmentItem {
  id: string;
  reference_code: string;
  status: string;
  source: string;
  starts_at: string;
  ends_at: string;
  provider_id: string | null;
  chair_id: string | null;
  patients?: { first_name?: string; last_name?: string } | null;
  services?: { name?: string } | null;
  providers?: { display_name?: string } | null;
  resources?: { name?: string } | null;
}

export interface CalendarExceptionItem {
  id: string;
  kind: string;
  starts_at: string;
  ends_at: string;
  reason: string;
  provider_id: string | null;
}

export interface CalendarBusyBlockItem {
  id: string;
  provider_id: string | null;
  starts_at: string;
  ends_at: string;
  summary_label: string;
}

function getLocalDateKey(iso: string, timeZone: string): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date(iso));
  const map = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  return `${map.year}-${map.month}-${map.day}`;
}

function addDays(dateKey: string, delta: number): string {
  const [y, m, d] = dateKey.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + delta));
  return dt.toISOString().slice(0, 10);
}

function formatDayLabel(dateKey: string): string {
  const [y, m, d] = dateKey.split("-").map(Number);
  return new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(y, m - 1, d)));
}

function formatTimeRange(startsAt: string, endsAt: string, timeZone: string): string {
  const fmt = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hour: "numeric",
    minute: "2-digit",
  });
  return `${fmt.format(new Date(startsAt))} – ${fmt.format(new Date(endsAt))}`;
}

export default function StaffCalendarClient({
  timezone,
  initialDateKey,
  initialAppointments,
  initialExceptions,
  initialBusyBlocks,
  providers,
  canSync,
}: {
  timezone: string;
  initialDateKey: string;
  initialAppointments: CalendarAppointmentItem[];
  initialExceptions: CalendarExceptionItem[];
  initialBusyBlocks: CalendarBusyBlockItem[];
  providers: Array<{ id: string; display_name: string }>;
  canSync: boolean;
}) {
  const [viewMode, setViewMode] = useState<"week" | "day">("week");
  const [anchorDate, setAnchorDate] = useState(initialDateKey);
  const [providerFilter, setProviderFilter] = useState("all");
  const [appointments, setAppointments] = useState(initialAppointments);
  const [exceptions, setExceptions] = useState(initialExceptions);
  const [busyBlocks, setBusyBlocks] = useState(initialBusyBlocks);
  const [syncing, setSyncing] = useState(false);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);

  const visibleDays = useMemo(() => {
    if (viewMode === "day") return [anchorDate];
    return Array.from({ length: 5 }, (_, i) => addDays(anchorDate, i));
  }, [anchorDate, viewMode]);

  async function loadRange(nextAnchor: string) {
    setAnchorDate(nextAnchor);
    const fromIso = new Date(`${addDays(nextAnchor, -1)}T00:00:00Z`).toISOString();
    const toIso = new Date(`${addDays(nextAnchor, 8)}T23:59:59Z`).toISOString();
    const res = await fetch(
      `/api/staff/calendar?from=${encodeURIComponent(fromIso)}&to=${encodeURIComponent(toIso)}`
    );
    const data = await res.json();
    if (data.ok) {
      setAppointments(data.appointments);
      setExceptions(data.exceptions);
      setBusyBlocks(data.busyBlocks);
    }
  }

  async function handleSyncGoogle() {
    setSyncing(true);
    setSyncMessage(null);
    try {
      const res = await fetch("/api/staff/calendar", { method: "POST" });
      const data = await res.json();
      if (data.ok) {
        setSyncMessage(
          `Synced ${data.connectionsSynced} calendar connection(s); ${data.blocksStored} external busy block(s) active.`
        );
        await loadRange(anchorDate);
      } else {
        setSyncMessage(data.message || "Calendar sync failed.");
      }
    } finally {
      setSyncing(false);
    }
  }

  const filteredAppointments = useMemo(
    () =>
      appointments.filter(
        (a) =>
          a.status !== "cancelled" &&
          a.status !== "declined" &&
          (providerFilter === "all" || a.provider_id === providerFilter)
      ),
    [appointments, providerFilter]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Clinic Schedule Calendar
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Appointments, review holds, clinic closures, and Google Calendar busy blocks ({timezone}).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {canSync && (
            <button
              type="button"
              disabled={syncing}
              onClick={handleSyncGoogle}
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-800 shadow-2xs transition hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
            >
              <RefreshCw className={`h-4 w-4 ${syncing ? "animate-spin" : ""}`} />
              <span>{syncing ? "Syncing..." : "Sync Google Calendar"}</span>
            </button>
          )}
          <Link
            href="/staff/appointments?new=1"
            className="inline-flex h-10 items-center rounded-xl bg-[#0F4C3A] px-4 text-sm font-semibold text-white shadow-xs transition hover:bg-[#135D47]"
          >
            + Add Phone/Walk-In Visit
          </Link>
        </div>
      </div>

      {syncMessage && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-900">
          {syncMessage}
        </div>
      )}

      {/* Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => loadRange(addDays(anchorDate, viewMode === "day" ? -1 : -5))}
            className="h-9 w-9 rounded-xl border border-slate-200 flex items-center justify-center text-slate-700 hover:bg-slate-50 cursor-pointer"
            aria-label="Previous range"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => loadRange(initialDateKey)}
            className="h-9 rounded-xl border border-slate-200 px-3.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
          >
            Today
          </button>
          <button
            type="button"
            onClick={() => loadRange(addDays(anchorDate, viewMode === "day" ? 1 : 5))}
            className="h-9 w-9 rounded-xl border border-slate-200 flex items-center justify-center text-slate-700 hover:bg-slate-50 cursor-pointer"
            aria-label="Next range"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
          <span className="ml-2 text-sm font-bold text-slate-900 flex items-center gap-1.5">
            <CalendarIcon className="h-4 w-4 text-[#0F4C3A]" />
            {formatDayLabel(visibleDays[0])}
            {visibleDays.length > 1 && ` – ${formatDayLabel(visibleDays[visibleDays.length - 1])}`}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={providerFilter}
            onChange={(e) => setProviderFilter(e.target.value)}
            aria-label="Filter by provider"
            className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-800"
          >
            <option value="all">All Providers</option>
            {providers.map((p) => (
              <option key={p.id} value={p.id}>
                {p.display_name}
              </option>
            ))}
          </select>

          <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-0.5">
            {(["day", "week"] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setViewMode(mode)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize cursor-pointer ${
                  viewMode === mode
                    ? "bg-white text-[#0F4C3A] shadow-2xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {mode}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Day / Week Grid */}
      <div
        className={`grid gap-4 ${
          viewMode === "week" ? "md:grid-cols-2 xl:grid-cols-5" : "grid-cols-1"
        }`}
      >
        {visibleDays.map((dayKey) => {
          const dayAppts = filteredAppointments.filter(
            (a) => getLocalDateKey(a.starts_at, timezone) === dayKey
          );
          const dayExceptions = exceptions.filter(
            (e) =>
              getLocalDateKey(e.starts_at, timezone) <= dayKey &&
              getLocalDateKey(e.ends_at, timezone) >= dayKey
          );
          const dayBusy = busyBlocks.filter(
            (b) =>
              (providerFilter === "all" || !b.provider_id || b.provider_id === providerFilter) &&
              getLocalDateKey(b.starts_at, timezone) <= dayKey &&
              getLocalDateKey(b.ends_at, timezone) >= dayKey
          );

          return (
            <div
              key={dayKey}
              className="rounded-2xl border border-slate-200/80 bg-white shadow-2xs flex flex-col min-h-[260px]"
            >
              <div className="border-b border-slate-100 px-4 py-3 flex items-center justify-between bg-slate-50/70 rounded-t-2xl">
                <p className="text-sm font-bold text-slate-900">
                  {formatDayLabel(dayKey)}
                </p>
                <span className="rounded-full bg-white border border-slate-200 px-2 py-0.5 text-[11px] font-semibold text-slate-700 tabular-nums">
                  {dayAppts.length}
                </span>
              </div>

              <div className="p-3 space-y-2.5 flex-1">
                {dayExceptions.map((ex) => (
                  <div
                    key={ex.id}
                    className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-900"
                  >
                    <p className="font-bold uppercase tracking-wide text-[10px]">
                      {ex.kind}
                    </p>
                    <p className="font-medium mt-0.5">
                      {ex.reason || "Clinic Schedule Block"}
                    </p>
                  </div>
                ))}

                {dayBusy.map((blk) => (
                  <div
                    key={blk.id}
                    className="rounded-xl border border-indigo-200 bg-indigo-50/70 px-3 py-2 text-xs text-indigo-900"
                  >
                    <p className="font-bold text-[11px]">{blk.summary_label}</p>
                    <p className="text-[11px] text-indigo-700 mt-0.5">
                      {formatTimeRange(blk.starts_at, blk.ends_at, timezone)}
                    </p>
                  </div>
                ))}

                {dayAppts.length === 0 && dayExceptions.length === 0 && dayBusy.length === 0 && (
                  <p className="text-xs text-slate-400 text-center py-8">
                    No scheduled visits
                  </p>
                )}

                {dayAppts.map((appt) => (
                  <Link
                    key={appt.id}
                    href={`/staff/appointments/${appt.id}`}
                    className="block rounded-xl border border-slate-200/90 bg-white p-3 hover:border-[#135D47] hover:shadow-xs transition"
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-xs font-bold text-[#0F4C3A] tabular-nums">
                        {formatTimeRange(appt.starts_at, appt.ends_at, timezone)}
                      </span>
                      <StatusBadge status={appt.status} />
                    </div>
                    <p className="text-xs font-bold text-slate-900 truncate">
                      {appt.patients?.first_name} {appt.patients?.last_name}
                    </p>
                    <p className="text-[11px] text-slate-600 truncate mt-0.5">
                      {appt.services?.name}
                    </p>
                    <p className="text-[11px] text-slate-500 truncate mt-1">
                      {appt.providers?.display_name ?? "Provider"} &middot;{" "}
                      {appt.resources?.name ?? "Room"}
                    </p>
                  </Link>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
