"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowRight } from "lucide-react";
import {
  StatusBadge,
  formatClinicDateTime,
  getPatientInitials,
} from "@/components/staff/StaffBadges";
import type { StaffAppointmentRow } from "@/lib/server/staff/portal-data";

export interface DailyVolumePoint {
  dateKey: string;
  label: string;
  total: number;
  confirmed: number;
  requested: number;
  cancelled: number;
}

export interface BreakdownItem {
  name: string;
  count: number;
  percentage: number;
}

export interface SourceBreakdownItem {
  source: string;
  label: string;
  count: number;
}

export interface ScheduleExceptionItem {
  id: string;
  kind: string;
  starts_at: string;
  ends_at: string;
  reason: string | null;
  provider_id: string | null;
  resource_id: string | null;
}

export interface OverviewMetrics {
  totalAppointments: number;
  confirmedCount: number;
  requestedCount: number;
  cancelledCount: number;
  onlineCount: number;
  upcomingCount: number;
  activeHoldsCount: number;
  expiringSoonCount: number;
  expiredHoldsCount: number;
  openCasesCount: number;
  failedNotificationsCount: number;
  sentNotificationsCount: number;
  totalNotificationsCount: number;
  reconciliationCount: number;
  patientCount: number;
}

function CircularGauge({
  percentage,
  color,
  trackColor,
  label,
  sublabel,
}: {
  percentage: number;
  color: string;
  trackColor: string;
  label: string;
  sublabel: string;
}) {
  const clamped = Math.max(0, Math.min(100, percentage));
  const radius = 32;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div className="flex flex-col items-center text-center gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4">
      <div className="relative h-20 w-20 shrink-0 flex items-center justify-center">
        <svg className="h-20 w-20 -rotate-90" viewBox="0 0 80 80" aria-hidden="true">
          <circle
            cx="40"
            cy="40"
            r={radius}
            fill="none"
            stroke={trackColor}
            strokeWidth="8"
          />
          <circle
            cx="40"
            cy="40"
            r={radius}
            fill="none"
            stroke={color}
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            className="transition-all duration-500"
          />
        </svg>
        <span className="absolute text-base font-bold tabular-nums text-slate-900">
          {clamped}%
        </span>
      </div>
      <div className="min-w-0 w-full">
        <p className="text-sm font-bold text-slate-900 leading-snug">{label}</p>
        <p className="text-xs text-slate-600 mt-0.5 leading-snug">{sublabel}</p>
      </div>
    </div>
  );
}

function buildTrendPath(values: number[], width: number, height: number): {
  linePath: string;
  areaPath: string;
  points: Array<{ x: number; y: number; value: number }>;
} {
  const padX = 8;
  const padTop = 10;
  const padBottom = 10;
  const usableW = Math.max(1, width - padX * 2);
  const usableH = Math.max(1, height - padTop - padBottom);
  const maxVal = Math.max(1, ...values);

  const pts = values.map((val, idx) => {
    const x =
      values.length <= 1
        ? padX + usableW / 2
        : padX + (idx / (values.length - 1)) * usableW;
    const y = padTop + usableH - (val / maxVal) * usableH;
    return { x, y, value: val };
  });

  if (pts.length === 0) {
    return { linePath: "", areaPath: "", points: [] };
  }

  let linePath = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  for (let i = 1; i < pts.length; i += 1) {
    const prev = pts[i - 1];
    const curr = pts[i];
    const cx = ((prev.x + curr.x) / 2).toFixed(1);
    linePath += ` C ${cx} ${prev.y.toFixed(1)}, ${cx} ${curr.y.toFixed(1)}, ${curr.x.toFixed(1)} ${curr.y.toFixed(1)}`;
  }

  const bottomY = (height - padBottom).toFixed(1);
  const areaPath = `${linePath} L ${pts[pts.length - 1].x.toFixed(1)} ${bottomY} L ${pts[0].x.toFixed(1)} ${bottomY} Z`;
  return { linePath, areaPath, points: pts };
}

export default function StaffOverviewClient({
  timezone,
  appointments,
  recentAppointments,
  exceptions,
  dailyVolume,
  serviceBreakdown,
  providerBreakdown,
  sourceBreakdown,
  metrics,
}: {
  timezone: string;
  appointments: StaffAppointmentRow[];
  recentAppointments: StaffAppointmentRow[];
  exceptions: ScheduleExceptionItem[];
  dailyVolume: DailyVolumePoint[];
  serviceBreakdown: BreakdownItem[];
  providerBreakdown: BreakdownItem[];
  sourceBreakdown: SourceBreakdownItem[];
  metrics: OverviewMetrics;
}) {
  const [activityWindow, setActivityWindow] = useState<"14d" | "7d">("14d");
  const [hoveredDay, setHoveredDay] = useState<string | null>(null);
  const [momentumTab, setMomentumTab] = useState<"overview" | "channels">("overview");
  const [rankTab, setRankTab] = useState<"services" | "providers">("services");
  const [tableTab, setTableTab] = useState<"upcoming" | "recent">(
    appointments.length > 0 ? "upcoming" : "recent"
  );

  const visibleDaily = useMemo(() => {
    if (activityWindow === "7d") {
      return dailyVolume.slice(2, 10);
    }
    return dailyVolume;
  }, [activityWindow, dailyVolume]);

  const maxDailyTotal = useMemo(
    () => Math.max(3, ...visibleDaily.map((d) => d.total)),
    [visibleDaily]
  );

  const avgDailyTotal = useMemo(() => {
    if (visibleDaily.length === 0) return 0;
    const sum = visibleDaily.reduce((acc, d) => acc + d.total, 0);
    return Number((sum / visibleDaily.length).toFixed(1));
  }, [visibleDaily]);

  const avgLinePercent = Math.min(
    94,
    Math.round((avgDailyTotal / maxDailyTotal) * 100)
  );

  const trendChart = useMemo(
    () => buildTrendPath(dailyVolume.map((d) => d.total), 320, 112),
    [dailyVolume]
  );

  const confirmationRate =
    metrics.totalAppointments > 0
      ? Math.round((metrics.confirmedCount / metrics.totalAppointments) * 100)
      : 0;
  const onlineShare =
    metrics.totalAppointments > 0
      ? Math.round((metrics.onlineCount / metrics.totalAppointments) * 100)
      : 0;
  const deliveryRate =
    metrics.totalNotificationsCount > 0
      ? Math.round(
          (metrics.sentNotificationsCount / metrics.totalNotificationsCount) * 100
        )
      : 100;

  const activeList =
    rankTab === "services" ? serviceBreakdown : providerBreakdown;

  const tableRows = tableTab === "upcoming" ? appointments : recentAppointments;

  const queueItems = [
    {
      label: "Pending Holds",
      value: metrics.activeHoldsCount,
      href: "/staff/reviews",
      tone:
        metrics.activeHoldsCount > 0
          ? "border-amber-200 bg-amber-50/80 text-amber-900"
          : "border-slate-200 bg-white text-slate-900",
    },
    {
      label: "Expiring < 4h",
      value: metrics.expiringSoonCount,
      href: "/staff/reviews",
      tone:
        metrics.expiringSoonCount > 0
          ? "border-rose-200 bg-rose-50/80 text-rose-900"
          : "border-slate-200 bg-white text-slate-900",
    },
    {
      label: "Open Cases",
      value: metrics.openCasesCount,
      href: "/staff/inbox",
      tone:
        metrics.openCasesCount > 0
          ? "border-sky-200 bg-sky-50/80 text-sky-900"
          : "border-slate-200 bg-white text-slate-900",
    },
    {
      label: "Failed / Reconcile",
      value: `${metrics.failedNotificationsCount} / ${metrics.reconciliationCount}`,
      href: "/staff/inbox",
      tone:
        metrics.failedNotificationsCount + metrics.reconciliationCount > 0
          ? "border-rose-200 bg-rose-50/80 text-rose-900"
          : "border-slate-200 bg-white text-slate-900",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Clinic Overview
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Live scheduling volume, operational health, and patient intake queues.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            href="/staff/reviews"
            className="inline-flex h-10 items-center justify-center rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 shadow-2xs transition hover:bg-slate-50 hover:text-slate-900"
          >
            Review Queue ({metrics.activeHoldsCount})
          </Link>
          <Link
            href="/staff/appointments"
            className="inline-flex h-10 items-center justify-center rounded-xl bg-[#0F4C3A] px-4 text-sm font-semibold text-white shadow-xs transition hover:bg-[#135D47]"
          >
            Manage Appointments
          </Link>
        </div>
      </div>

      {/* Row 1: Booking Volume Bar Chart + Momentum & Channels */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left 8-col Bar Chart */}
        <section className="lg:col-span-8 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-2xs flex flex-col justify-between">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2.5">
                <h2 className="text-base font-bold text-slate-900">
                  Booking Activity
                </h2>
                <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
                  {metrics.upcomingCount} next 7d
                </span>
              </div>
              <p className="text-xs font-medium text-slate-500 mt-1">
                Confirmed, requested, and cancelled visits across your rolling schedule window
              </p>
            </div>

            <div className="inline-flex rounded-full bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => setActivityWindow("14d")}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  activityWindow === "14d"
                    ? "bg-[#0F4C3A] text-white shadow-2xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                14-Day Window
              </button>
              <button
                type="button"
                onClick={() => setActivityWindow("7d")}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  activityWindow === "7d"
                    ? "bg-[#0F4C3A] text-white shadow-2xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Next 7 Days
              </button>
            </div>
          </div>

          {/* Chart Body */}
          <div className="mt-6 pt-4">
            <div className="relative h-40">
              {/* Dashed average line scoped inside the bar plot height */}
              <div
                className="pointer-events-none absolute left-0 right-0 border-t-2 border-dashed border-amber-400/90 z-10 flex justify-end"
                style={{
                  bottom: `${Math.min(92, Math.max(avgLinePercent, 8))}%`,
                }}
              >
                <span className="-mt-6 rounded-md bg-amber-50 border border-amber-200 px-2 py-0.5 text-[11px] font-semibold text-amber-800 shadow-2xs">
                  Avg {avgDailyTotal}/day
                </span>
              </div>

              <div className="flex items-end justify-between gap-1.5 sm:gap-2.5 h-full">
                {visibleDaily.map((day) => {
                  const barHeightPct =
                    day.total > 0
                      ? Math.max(12, Math.round((day.total / maxDailyTotal) * 100))
                      : 0;
                  const confirmedPct =
                    day.total > 0 ? (day.confirmed / day.total) * 100 : 0;
                  const requestedPct =
                    day.total > 0 ? (day.requested / day.total) * 100 : 0;
                  const cancelledPct =
                    day.total > 0 ? (day.cancelled / day.total) * 100 : 0;
                  const isHovered = hoveredDay === day.dateKey;

                  return (
                    <div
                      key={day.dateKey}
                      onMouseEnter={() => setHoveredDay(day.dateKey)}
                      onMouseLeave={() => setHoveredDay(null)}
                      className="relative flex-1 min-w-0 flex flex-col items-center h-full justify-end group"
                    >
                      {isHovered && (
                        <div className="absolute -top-2 -translate-y-full z-20 w-40 rounded-xl bg-slate-900 px-3 py-2 text-xs text-white shadow-lg pointer-events-none">
                          <p className="font-semibold text-white">{day.label}</p>
                          <p className="text-emerald-300 mt-1">
                            Confirmed: {day.confirmed}
                          </p>
                          <p className="text-amber-300">
                            Requested: {day.requested}
                          </p>
                          <p className="text-slate-300">
                            Cancelled: {day.cancelled}
                          </p>
                        </div>
                      )}

                      <div className="w-full max-w-[34px] h-full rounded-t-xl bg-slate-100/90 flex flex-col justify-end overflow-hidden transition group-hover:ring-2 group-hover:ring-[#135D47]/30">
                        {day.total > 0 && (
                          <div
                            style={{ height: `${barHeightPct}%` }}
                            className="w-full flex flex-col-reverse overflow-hidden rounded-t-lg transition-all duration-300"
                          >
                            {confirmedPct > 0 && (
                              <div
                                style={{ height: `${confirmedPct}%` }}
                                className="w-full bg-[#135D47]"
                              />
                            )}
                            {requestedPct > 0 && (
                              <div
                                style={{ height: `${requestedPct}%` }}
                                className="w-full bg-amber-500"
                              />
                            )}
                            {cancelledPct > 0 && (
                              <div
                                style={{ height: `${cancelledPct}%` }}
                                className="w-full bg-slate-400"
                              />
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="mt-2.5 flex items-center justify-between gap-1.5 sm:gap-2.5">
              {visibleDaily.map((day) => (
                <span
                  key={day.dateKey}
                  className="flex-1 min-w-0 text-center text-[11px] font-semibold text-slate-600 truncate"
                >
                  {day.label.split(" ")[1] ?? day.label}
                </span>
              ))}
            </div>

            <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
              <div className="flex flex-wrap items-center gap-4">
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <span className="h-2.5 w-2.5 rounded-sm bg-[#135D47]" />
                  Confirmed ({metrics.confirmedCount})
                </span>
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <span className="h-2.5 w-2.5 rounded-sm bg-amber-500" />
                  Pending Hold ({metrics.requestedCount})
                </span>
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <span className="h-2.5 w-2.5 rounded-sm bg-slate-400" />
                  Cancelled / Closed ({metrics.cancelledCount})
                </span>
              </div>
              <span className="font-medium text-slate-500">
                Timezone: {timezone}
              </span>
            </div>
          </div>
        </section>

        {/* Right 4-col Momentum & Channel Card */}
        <section className="lg:col-span-4 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-2xs flex flex-col justify-between gap-5">
          <div className="space-y-4">
            <div className="grid grid-cols-2 rounded-full bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => setMomentumTab("overview")}
                className={`rounded-full py-2 text-xs font-semibold transition cursor-pointer ${
                  momentumTab === "overview"
                    ? "bg-[#0F4C3A] text-white shadow-2xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Volume Trend
              </button>
              <button
                type="button"
                onClick={() => setMomentumTab("channels")}
                className={`rounded-full py-2 text-xs font-semibold transition cursor-pointer ${
                  momentumTab === "channels"
                    ? "bg-[#0F4C3A] text-white shadow-2xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Booking Channels
              </button>
            </div>

            {momentumTab === "overview" ? (
              <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 space-y-4">
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-xl bg-white p-2.5 border border-slate-200/70">
                    <p className="text-xl font-bold tabular-nums text-[#0F4C3A]">
                      {metrics.totalAppointments}
                    </p>
                    <p className="text-[11px] font-semibold text-slate-600 mt-0.5">
                      Total Visits
                    </p>
                  </div>
                  <div className="rounded-xl bg-white p-2.5 border border-slate-200/70">
                    <p className="text-xl font-bold tabular-nums text-slate-900">
                      {metrics.confirmedCount}
                    </p>
                    <p className="text-[11px] font-semibold text-slate-600 mt-0.5">
                      Confirmed
                    </p>
                  </div>
                  <div className="rounded-xl bg-white p-2.5 border border-slate-200/70">
                    <p className="text-xl font-bold tabular-nums text-slate-900">
                      {metrics.patientCount}
                    </p>
                    <p className="text-[11px] font-semibold text-slate-600 mt-0.5">
                      Patients
                    </p>
                  </div>
                </div>

                <div>
                  <svg
                    viewBox="0 0 320 112"
                    className="w-full h-28 overflow-visible"
                    aria-label="14-day booking volume trend"
                  >
                    <defs>
                      <linearGradient
                        id="staffTrendFill"
                        x1="0"
                        y1="0"
                        x2="0"
                        y2="1"
                      >
                        <stop offset="0%" stopColor="#135D47" stopOpacity="0.24" />
                        <stop offset="100%" stopColor="#135D47" stopOpacity="0.01" />
                      </linearGradient>
                    </defs>
                    {trendChart.areaPath && (
                      <path
                        d={trendChart.areaPath}
                        fill="url(#staffTrendFill)"
                      />
                    )}
                    {trendChart.linePath && (
                      <path
                        d={trendChart.linePath}
                        fill="none"
                        stroke="#135D47"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                      />
                    )}
                    {trendChart.points.map((pt, idx) =>
                      pt.value > 0 ? (
                        <circle
                          key={idx}
                          cx={pt.x}
                          cy={pt.y}
                          r="3.5"
                          fill="#ffffff"
                          stroke="#135D47"
                          strokeWidth="2"
                        />
                      ) : null
                    )}
                  </svg>
                  <div className="flex items-center justify-between text-[11px] font-medium text-slate-500 mt-1">
                    <span>{dailyVolume[0]?.label ?? ""}</span>
                    <span>{dailyVolume[Math.floor(dailyVolume.length / 2)]?.label ?? ""}</span>
                    <span>{dailyVolume[dailyVolume.length - 1]?.label ?? ""}</span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 space-y-3">
                {sourceBreakdown.length === 0 ? (
                  <p className="text-sm text-slate-600 py-8 text-center">
                    No booking channel history recorded yet.
                  </p>
                ) : (
                  sourceBreakdown.map((item) => {
                    const pct =
                      metrics.totalAppointments > 0
                        ? Math.round((item.count / metrics.totalAppointments) * 100)
                        : 0;
                    return (
                      <div key={item.source} className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs font-semibold text-slate-800">
                          <span>{item.label}</span>
                          <span className="tabular-nums text-slate-600">
                            {item.count} ({pct}%)
                          </span>
                        </div>
                        <div className="h-2 w-full rounded-full bg-slate-200 overflow-hidden">
                          <div
                            style={{
                              width: item.count > 0 ? `${Math.max(pct, 6)}%` : "0%",
                            }}
                            className="h-full rounded-full bg-[#135D47]"
                          />
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            )}
          </div>

          <div className="flex items-center justify-between text-xs text-slate-600 pt-1">
            <span>Schedule exceptions active</span>
            <Link
              href="/staff/settings"
              className="inline-flex items-center gap-1 font-semibold text-[#0F4C3A] hover:underline"
            >
              <span>{exceptions.length} configured</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </section>
      </div>

      {/* Row 2: Operational Health Gauges + Top Services / Providers */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <section className="lg:col-span-7 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-2xs space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Operational Health
              </h2>
              <p className="text-xs font-medium text-slate-500 mt-0.5">
                Real-time conversion, self-service intake, and patient messaging reliability
              </p>
            </div>
            <Link
              href="/staff/inbox"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F4C3A] hover:underline"
            >
              <span>Inspect Delivery Log</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <CircularGauge
              percentage={confirmationRate}
              color="#D97706"
              trackColor="#FEF3C7"
              label="Confirmed Share"
              sublabel={`${metrics.confirmedCount} of ${metrics.totalAppointments} visits`}
            />
            <CircularGauge
              percentage={onlineShare}
              color="#135D47"
              trackColor="#D1FAE5"
              label="Online & AI Intake"
              sublabel={`${metrics.onlineCount} digital bookings`}
            />
            <CircularGauge
              percentage={deliveryRate}
              color="#4F46E5"
              trackColor="#E0E7FF"
              label="Notification Health"
              sublabel={`${metrics.sentNotificationsCount} of ${metrics.totalNotificationsCount} sent`}
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
            {queueItems.map((item) => (
              <Link
                key={item.label}
                href={item.href}
                className={`rounded-xl border p-3.5 transition hover:shadow-xs ${item.tone}`}
              >
                <p className="text-xs font-semibold opacity-80">{item.label}</p>
                <p className="mt-1 text-xl font-bold tabular-nums">{item.value}</p>
              </Link>
            ))}
          </div>
        </section>

        <section className="lg:col-span-5 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-2xs flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Demand Mix
              </h2>
              <p className="text-xs font-medium text-slate-500 mt-0.5">
                Volume distribution across treatments &amp; clinicians
              </p>
            </div>

            <div className="inline-flex rounded-full bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => setRankTab("services")}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition cursor-pointer ${
                  rankTab === "services"
                    ? "bg-[#0F4C3A] text-white shadow-2xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Services
              </button>
              <button
                type="button"
                onClick={() => setRankTab("providers")}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition cursor-pointer ${
                  rankTab === "providers"
                    ? "bg-[#0F4C3A] text-white shadow-2xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Providers
              </button>
            </div>
          </div>

          <div className="space-y-3.5 flex-1">
            {activeList.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 py-10 text-center text-sm text-slate-500">
                No booking distribution data yet.
              </div>
            ) : (
              activeList.map((item, idx) => (
                <div key={item.name} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-3 text-sm">
                    <span className="font-semibold text-slate-800 truncate">
                      <span className="text-slate-400 font-bold mr-2">
                        {idx + 1}.
                      </span>
                      {item.name}
                    </span>
                    <span className="shrink-0 text-xs font-semibold tabular-nums text-slate-700 bg-slate-100 rounded-md px-2 py-0.5">
                      {item.count} · {item.percentage}%
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                    <div
                      style={{
                        width:
                          item.count > 0
                            ? `${Math.max(item.percentage, 6)}%`
                            : "0%",
                      }}
                      className="h-full rounded-full bg-[#135D47]"
                    />
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      </div>

      {/* Row 3: Enterprise Appointments Table */}
      <section className="rounded-2xl border border-slate-200/80 bg-white shadow-2xs overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 px-6 py-4">
          <div className="flex items-center gap-3">
            <h2 className="text-base font-bold text-slate-900">
              Schedule &amp; Recent Activity
            </h2>
            <div className="inline-flex rounded-full bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => setTableTab("upcoming")}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition cursor-pointer ${
                  tableTab === "upcoming"
                    ? "bg-[#0F4C3A] text-white shadow-2xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Next 7 Days ({appointments.length})
              </button>
              <button
                type="button"
                onClick={() => setTableTab("recent")}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition cursor-pointer ${
                  tableTab === "recent"
                    ? "bg-[#0F4C3A] text-white shadow-2xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Recent Bookings ({recentAppointments.length})
              </button>
            </div>
          </div>

          <Link
            href="/staff/appointments"
            className="inline-flex items-center gap-1 text-sm font-semibold text-[#0F4C3A] hover:underline"
          >
            <span>View All Appointments</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {tableRows.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm font-semibold text-slate-900">
              {tableTab === "upcoming"
                ? "No active appointments in the next 7 days"
                : "No appointments recorded yet"}
            </p>
            <p className="text-sm text-slate-600 mt-1">
              {tableTab === "upcoming"
                ? "Switch to Recent Bookings or create a new appointment from the header."
                : "Bookings submitted from the public scheduler or staff desk appear here."}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left">
              <thead>
                <tr className="bg-slate-50/90 text-xs font-semibold uppercase tracking-wider text-slate-600">
                  <th className="px-4 py-3.5">Reference</th>
                  <th className="px-4 py-3.5">Patient</th>
                  <th className="px-4 py-3.5">Service</th>
                  <th className="px-4 py-3.5">Scheduled Time</th>
                  <th className="px-4 py-3.5">Provider / Chair</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5">Channel</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {tableRows.map((appt) => (
                  <tr
                    key={appt.id}
                    className="hover:bg-slate-50/80 transition-colors"
                  >
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <Link
                        href={`/staff/appointments/${appt.id}`}
                        className="inline-flex items-center rounded-lg bg-slate-100 px-2.5 py-1 font-[family-name:var(--font-portal-mono)] text-xs font-semibold text-[#0F4C3A] hover:bg-emerald-50 hover:underline"
                      >
                        {appt.reference_code}
                      </Link>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-2.5 min-w-[175px]">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-xs font-bold text-[#0F4C3A]">
                          {getPatientInitials(
                            appt.patient
                              ? `${appt.patient.first_name} ${appt.patient.last_name}`
                              : null
                          )}
                        </span>
                        <div className="min-w-0">
                          <p className="font-semibold text-slate-900 truncate">
                            {appt.patient
                              ? `${appt.patient.first_name} ${appt.patient.last_name}`
                              : "Patient"}
                          </p>
                          <p className="text-xs text-slate-600 truncate max-w-[185px]">
                            {appt.patient?.email ?? appt.patient?.phone ?? "—"}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 font-medium text-slate-800">
                      {appt.service?.name ?? "Dental Service"}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap text-slate-700 font-medium">
                      {formatClinicDateTime(appt.starts_at, timezone)}
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-medium text-slate-900">
                        {appt.provider?.display_name ?? "Unassigned"}
                      </p>
                      <p className="text-xs text-slate-600">
                        {appt.chair?.name ?? appt.chair?.code ?? "—"}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <StatusBadge status={appt.status} />
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap capitalize text-slate-700 font-medium">
                      {appt.source.replace("_", " ")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
