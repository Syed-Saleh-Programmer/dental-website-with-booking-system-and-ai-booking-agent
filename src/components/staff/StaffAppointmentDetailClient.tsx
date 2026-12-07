"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import type { StaffAppointmentRow } from "@/lib/server/staff/portal-data";
import { StatusBadge, formatClinicDateTime } from "./StaffBadges";
import { SkeletonBlock } from "./StaffSkeletons";

interface EventRow {
  id: string;
  event_type: string;
  from_status: string | null;
  to_status: string | null;
  actor_type: string;
  reason: string | null;
  created_at: string;
}

interface NotificationRow {
  id: string;
  template_key: string;
  recipient_email: string;
  status: string;
  last_error: string | null;
  created_at: string;
}

const INPUT_CLS =
  "h-10 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 shadow-2xs transition focus:border-[#135D47] focus:outline-none focus:ring-2 focus:ring-[#135D47]/15";

export default function StaffAppointmentDetailClient({
  appointment,
  events,
  notifications,
  timezone,
}: {
  appointment: StaffAppointmentRow;
  events: EventRow[];
  notifications: NotificationRow[];
  timezone: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [newStartsAtLocal, setNewStartsAtLocal] = useState("");
  const [reason, setReason] = useState("");
  const [staffNotes, setStaffNotes] = useState(appointment.staff_notes);

  async function runPatch(payload: Record<string, unknown>, okText: string) {
    setError(null);
    setMessage(null);
    setBusy(true);
    try {
      const res = await fetch(`/api/staff/appointments/${appointment.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.message ?? "Update failed.");
        return;
      }
      setMessage(okText);
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function runHoldDecision(decision: "approve" | "decline") {
    setError(null);
    setMessage(null);
    setBusy(true);
    try {
      const res = await fetch(`/api/staff/holds/${appointment.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ decision, reason }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.message ?? "Hold decision failed.");
        return;
      }
      setMessage(
        decision === "approve"
          ? "Request approved and confirmed."
          : "Request declined and slot released."
      );
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            href="/staff/appointments"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#0F4C3A]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Appointments</span>
          </Link>
          <div className="flex flex-wrap items-center gap-3 mt-1.5">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 font-[family-name:var(--font-portal-mono)]">
              {appointment.reference_code}
            </h1>
            <StatusBadge status={appointment.status} />
            <span className="rounded-full bg-slate-100 border border-slate-200 px-2.5 py-0.5 text-xs font-semibold text-slate-700 tabular-nums capitalize">
              v{appointment.version} · {appointment.source.replace("_", " ")}
            </span>
          </div>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800">
          {error}
        </div>
      )}
      {message && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
          {message}
        </div>
      )}

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-2xs grid sm:grid-cols-2 gap-6">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                Patient
              </p>
              <p className="text-base font-bold text-slate-900">
                {appointment.patient
                  ? `${appointment.patient.first_name} ${appointment.patient.last_name}`
                  : "—"}
              </p>
              <p className="text-sm text-slate-700 mt-1">
                {appointment.patient?.phone || "No phone on file"}
              </p>
              <p className="text-sm text-slate-700">
                {appointment.patient?.email || "No email on file"}
              </p>
              <p className="text-xs font-semibold text-slate-500 mt-2 uppercase">
                Preferred Locale: {appointment.patient?.preferred_language ?? "en"}
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                Schedule &amp; Resources
              </p>
              <p className="text-base font-bold text-slate-900">
                {appointment.service?.name ?? "—"}
              </p>
              <p className="text-sm font-medium text-slate-700 mt-1 tabular-nums">
                {formatClinicDateTime(appointment.starts_at, timezone)}
              </p>
              <p className="text-sm text-slate-600 mt-0.5">
                {appointment.provider?.display_name ?? "—"} ·{" "}
                {appointment.chair?.name ?? appointment.chair?.code ?? "—"}
              </p>
            </div>
            {appointment.patient_notes && (
              <div className="sm:col-span-2 rounded-xl bg-slate-50 border border-slate-200 px-4 py-3 text-sm text-slate-700">
                <span className="font-semibold text-slate-900">Patient note:</span>{" "}
                {appointment.patient_notes}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-2xs space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">
                Desk Actions &amp; Notes
              </h2>
              {busy && <SkeletonBlock className="h-4 w-24" />}
            </div>

            {appointment.status === "requested" && (
              <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 space-y-3">
                <p className="text-sm font-semibold text-amber-900">
                  Hold status: {appointment.hold?.status ?? "unknown"} · Expires{" "}
                  {appointment.hold?.expires_at
                    ? formatClinicDateTime(appointment.hold.expires_at, timezone)
                    : "—"}
                </p>
                <div className="flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => runHoldDecision("approve")}
                    className="h-10 rounded-xl bg-[#0F4C3A] px-4 text-sm font-semibold text-white hover:bg-[#135D47] disabled:opacity-50 cursor-pointer"
                  >
                    Approve &amp; Confirm
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => runHoldDecision("decline")}
                    className="h-10 rounded-xl border border-rose-300 bg-white px-4 text-sm font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-50 cursor-pointer"
                  >
                    Decline Hold
                  </button>
                </div>
              </div>
            )}

            {["confirmed", "arrived"].includes(appointment.status) && (
              <div className="flex flex-wrap gap-2.5">
                {appointment.status === "confirmed" && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      runPatch(
                        {
                          action: "status",
                          expectedVersion: appointment.version,
                          nextStatus: "arrived",
                          reason,
                        },
                        "Patient marked arrived."
                      )
                    }
                    className="h-10 rounded-xl bg-[#0F4C3A] px-4 text-sm font-semibold text-white hover:bg-[#135D47] disabled:opacity-50 cursor-pointer"
                  >
                    Mark Arrived
                  </button>
                )}
                {appointment.status === "arrived" && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      runPatch(
                        {
                          action: "status",
                          expectedVersion: appointment.version,
                          nextStatus: "completed",
                          reason,
                        },
                        "Visit marked completed."
                      )
                    }
                    className="h-10 rounded-xl bg-[#0F4C3A] px-4 text-sm font-semibold text-white hover:bg-[#135D47] disabled:opacity-50 cursor-pointer"
                  >
                    Mark Completed
                  </button>
                )}
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    runPatch(
                      {
                        action: "status",
                        expectedVersion: appointment.version,
                        nextStatus: "no_show",
                        reason,
                      },
                      "Visit marked no-show."
                    )
                  }
                  className="h-10 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
                >
                  Mark No-Show
                </button>
              </div>
            )}

            {["confirmed", "requested"].includes(appointment.status) && (
              <div className="grid sm:grid-cols-3 gap-3 pt-4 border-t border-slate-100">
                <input
                  type="datetime-local"
                  value={newStartsAtLocal}
                  onChange={(e) => setNewStartsAtLocal(e.target.value)}
                  className={INPUT_CLS}
                />
                <input
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Reason for change"
                  className={INPUT_CLS}
                />
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={busy || !newStartsAtLocal}
                    onClick={() =>
                      runPatch(
                        {
                          action: "reschedule",
                          expectedVersion: appointment.version,
                          newStartsAt: new Date(newStartsAtLocal).toISOString(),
                          reason,
                        },
                        "Appointment rescheduled."
                      )
                    }
                    className="h-10 flex-1 rounded-xl bg-[#0F4C3A] px-3 text-sm font-semibold text-white hover:bg-[#135D47] disabled:opacity-40 cursor-pointer"
                  >
                    Reschedule
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      runPatch(
                        {
                          action: "cancel",
                          expectedVersion: appointment.version,
                          reason: reason || "Cancelled by staff",
                        },
                        "Appointment cancelled."
                      )
                    }
                    className="h-10 rounded-xl border border-rose-300 bg-white px-3.5 text-sm font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-40 cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}

            <div className="pt-4 border-t border-slate-100 space-y-2.5">
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600">
                Internal Staff Notes
              </label>
              <textarea
                rows={3}
                value={staffNotes}
                onChange={(e) => setStaffNotes(e.target.value)}
                placeholder="Add clinical or front-desk context..."
                className="w-full rounded-xl border border-slate-200 bg-white p-3.5 text-sm text-slate-900 placeholder:text-slate-400 shadow-2xs transition focus:border-[#135D47] focus:outline-none focus:ring-2 focus:ring-[#135D47]/15"
              />
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  runPatch({ action: "notes", staffNotes }, "Staff notes saved.")
                }
                className="inline-flex h-10 items-center rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
              >
                Save Notes
              </button>
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs">
            <h2 className="text-base font-bold text-slate-900 mb-3.5">
              Notification Outbox
            </h2>
            {notifications.length === 0 ? (
              <p className="text-sm text-slate-600">No notifications queued.</p>
            ) : (
              <ul className="space-y-2.5 text-sm">
                {notifications.map((n) => (
                  <li
                    key={n.id}
                    className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-slate-900">
                        {n.template_key}
                      </span>
                      <span className="rounded-full bg-white border border-slate-200 px-2 py-0.5 uppercase text-[11px] font-semibold text-slate-700">
                        {n.status}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 mt-1 truncate">
                      {n.recipient_email}
                    </p>
                    {n.last_error && (
                      <p className="text-xs font-medium text-rose-700 mt-1">
                        {n.last_error}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs">
            <h2 className="text-base font-bold text-slate-900 mb-3.5">
              Audit Timeline
            </h2>
            <ul className="space-y-3.5 text-sm">
              {events.map((ev) => (
                <li key={ev.id} className="border-l-2 border-emerald-600/40 pl-3.5">
                  <p className="font-semibold text-slate-900">
                    {ev.event_type}
                    {ev.to_status && (
                      <>
                        {" "}
                        <ArrowRight className="inline h-3.5 w-3.5 align-text-bottom text-slate-400" />{" "}
                        {ev.to_status}
                      </>
                    )}
                  </p>
                  <p className="text-xs text-slate-500 tabular-nums mt-0.5">
                    {ev.actor_type} · {formatClinicDateTime(ev.created_at, timezone)}
                  </p>
                  {ev.reason && (
                    <p className="text-xs text-slate-700 mt-1">{ev.reason}</p>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
