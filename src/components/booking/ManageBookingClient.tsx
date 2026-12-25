"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";

interface ManagedAppointment {
  referenceCode: string;
  status: string;
  startsAt: string;
  endsAt: string;
  timezone: string;
  version: number;
  serviceKey: string;
  serviceName: string;
  bookingMode: "auto_confirm" | "staff_review";
  providerName: string;
  holdExpiresAt: string | null;
  holdStatus: string | null;
  followUpRequired: boolean;
  canReschedule: boolean;
  canCancel: boolean;
}

interface SlotItem {
  startsAt: string;
  endsAt: string;
  localDate: string;
  localTimeLabel: string;
}

const INPUT_CLS =
  "h-11 w-full rounded-xl border border-slate-300 bg-white px-4 text-sm font-medium text-[#041434] placeholder:text-slate-400 transition focus:border-[#0055D4] focus:outline-none focus:ring-2 focus:ring-[#0055D4]/15";

const STATUS_BADGE_MAP: Record<string, string> = {
  confirmed: "bg-emerald-50 text-emerald-800 border-emerald-200",
  requested: "bg-amber-50 text-amber-800 border-amber-200",
  arrived: "bg-sky-50 text-sky-800 border-sky-200",
  completed: "bg-slate-100 text-slate-700 border-slate-300",
  cancelled: "bg-rose-50 text-rose-800 border-rose-200",
  declined: "bg-rose-50 text-rose-800 border-rose-200",
  no_show: "bg-amber-50 text-amber-900 border-amber-200",
};

function cleanProviderLabel(name: string): string {
  return name.replace(/\s*\(Synthetic\)/gi, "").trim();
}

function formatLocalDateTime(iso: string, timeZone: string): string {
  return new Intl.DateTimeFormat("en-US", {
    timeZone,
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZoneName: "short",
  }).format(new Date(iso));
}

function formatShortDate(localDate: string): string {
  const [y, m, d] = localDate.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  return new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(dt);
}

export default function ManageBookingClient() {
  const [referenceCode, setReferenceCode] = useState("");
  const [contact, setContact] = useState("");
  const [sessionToken, setSessionToken] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [appointment, setAppointment] = useState<ManagedAppointment | null>(null);

  const [showReschedule, setShowReschedule] = useState(false);
  const [confirmingCancel, setConfirmingCancel] = useState(false);
  const [slots, setSlots] = useState<SlotItem[]>([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [selectedDay, setSelectedDay] = useState("");
  const [pickedStart, setPickedStart] = useState("");
  const [actionBusy, setActionBusy] = useState(false);

  const lookupByPayload = async (payload: {
    token?: string;
    referenceCode?: string;
    contact?: string;
  }) => {
    setLoading(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch("/api/booking/manage/lookup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        throw new Error(json.message || "Unable to find your appointment.");
      }
      setAppointment(json.appointment);
      setShowReschedule(false);
      setConfirmingCancel(false);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to find your appointment."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    async function restoreLastBooking() {
      let token = "";
      let refCode = "";
      try {
        const raw = window.sessionStorage.getItem("ccfdc_last_booking");
        if (raw) {
          const parsed = JSON.parse(raw) as {
            referenceCode?: string;
            managementToken?: string;
          };
          token = parsed.managementToken ?? "";
          refCode = parsed.referenceCode ?? "";
        }
      } catch {
        // Ignore storage errors
      }
      if (!token) return;

      try {
        const res = await fetch("/api/booking/manage/lookup", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token }),
        });
        const json = await res.json();
        if (!active || !res.ok || !json.ok) return;
        setSessionToken(token);
        if (refCode) setReferenceCode(refCode);
        setAppointment(json.appointment);
      } catch {
        // Leave lookup form ready
      }
    }
    void restoreLastBooking();
    return () => {
      active = false;
    };
  }, []);

  const handleLookupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSessionToken("");
    await lookupByPayload({ referenceCode, contact });
  };

  const openReschedule = async () => {
    if (!appointment) return;
    setConfirmingCancel(false);
    setShowReschedule(true);
    setSlotsLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams({ serviceKey: appointment.serviceKey });
      const res = await fetch(`/api/booking/slots?${qs.toString()}`, {
        cache: "no-store",
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        throw new Error(json.message || "Unable to load available times.");
      }
      const nextSlots = json.slots as SlotItem[];
      setSlots(nextSlots);
      setSelectedDay(nextSlots[0]?.localDate ?? "");
      setPickedStart("");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load available times."
      );
    } finally {
      setSlotsLoading(false);
    }
  };

  const slotDays = useMemo(
    () => Array.from(new Set(slots.map((s) => s.localDate))),
    [slots]
  );

  const slotsForDay = useMemo(
    () => slots.filter((s) => s.localDate === selectedDay),
    [slots, selectedDay]
  );

  const handleRescheduleConfirm = async () => {
    if (!appointment || !pickedStart) return;
    setActionBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch("/api/booking/manage/reschedule", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(sessionToken
            ? { token: sessionToken }
            : { referenceCode: appointment.referenceCode, contact }),
          expectedVersion: appointment.version,
          newStartsAt: pickedStart,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        throw new Error(json.message || "Unable to reschedule appointment.");
      }
      setNotice("Your appointment has been rescheduled.");
      await lookupByPayload(
        sessionToken
          ? { token: sessionToken }
          : { referenceCode: appointment.referenceCode, contact }
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to reschedule appointment."
      );
    } finally {
      setActionBusy(false);
    }
  };

  const handleCancelAppointment = async () => {
    if (!appointment) return;
    setActionBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch("/api/booking/manage/cancel", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(sessionToken
            ? { token: sessionToken }
            : { referenceCode: appointment.referenceCode, contact }),
          expectedVersion: appointment.version,
          reason: "Patient cancelled online",
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        throw new Error(json.message || "Unable to cancel appointment.");
      }
      setNotice("Your appointment has been cancelled.");
      setConfirmingCancel(false);
      await lookupByPayload(
        sessionToken
          ? { token: sessionToken }
          : { referenceCode: appointment.referenceCode, contact }
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to cancel appointment."
      );
    } finally {
      setActionBusy(false);
    }
  };

  return (
    <div className="grid lg:grid-cols-12 gap-8 items-start">
      <div className="lg:col-span-7 space-y-6">
        {!appointment && (
          <form
            onSubmit={handleLookupSubmit}
            className="bg-white rounded-2xl p-6 sm:p-8 lg:p-10 border border-slate-200 space-y-6"
          >
            <div>
              <h2 className="font-display font-bold uppercase text-3xl text-[#041434]">
                Find your appointment
              </h2>
              <p className="text-sm text-slate-600 mt-1 leading-relaxed">
                Enter your booking reference and the email or phone number used
                when booking.
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-800"
              >
                {error}
              </div>
            )}

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="manage-ref"
                  className="block text-xs font-bold uppercase tracking-wide text-slate-700 mb-1.5"
                >
                  Booking Reference *
                </label>
                <input
                  id="manage-ref"
                  type="text"
                  required
                  value={referenceCode}
                  onChange={(e) => setReferenceCode(e.target.value.toUpperCase())}
                  placeholder="CCF-XXXXXX"
                  className={`${INPUT_CLS} font-mono uppercase`}
                />
              </div>
              <div>
                <label
                  htmlFor="manage-contact"
                  className="block text-xs font-bold uppercase tracking-wide text-slate-700 mb-1.5"
                >
                  Email or Phone *
                </label>
                <input
                  id="manage-contact"
                  type="text"
                  required
                  value={contact}
                  onChange={(e) => setContact(e.target.value)}
                  placeholder="Email address or phone"
                  className={INPUT_CLS}
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-slate-100">
              <Link
                href="/book"
                className="text-sm font-semibold text-cyan-700 hover:text-cyan-800 underline underline-offset-4"
              >
                Book a new visit
              </Link>
              <button
                type="submit"
                disabled={loading}
                className="h-11 rounded-full bg-[#38BDF8] px-8 text-sm font-extrabold text-[#041434] hover:bg-[#7DD3FC] transition-colors disabled:opacity-60 cursor-pointer"
              >
                {loading ? "Looking up..." : "View Appointment"}
              </button>
            </div>
          </form>
        )}

        {appointment && (
          <div className="bg-white rounded-3xl p-6 sm:p-8 lg:p-10 border border-slate-200/80 shadow-xs space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-6">
              <div>
                <p className="inline-flex items-center rounded-lg bg-slate-100 px-2.5 py-1 font-mono text-xs font-bold text-blue-950 mb-2">
                  {appointment.referenceCode}
                </p>
                <h2 className="font-sans font-bold text-2xl sm:text-3xl text-blue-950">
                  {appointment.serviceName}
                </h2>
              </div>
              <span
                className={`rounded-full border px-3.5 py-1 text-xs font-bold uppercase tracking-wider ${
                  STATUS_BADGE_MAP[appointment.status] ??
                  "bg-slate-100 text-slate-800 border-slate-200"
                }`}
              >
                {appointment.status.replace("_", " ")}
              </span>
            </div>

            {notice && (
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-semibold text-emerald-900">
                {notice}
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-800"
              >
                {error}
              </div>
            )}

            <div className="grid sm:grid-cols-2 gap-4 bg-slate-50 border border-slate-200/70 rounded-2xl p-5 text-sm">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-1">
                  Scheduled Time
                </p>
                <p className="font-bold text-blue-950">
                  {formatLocalDateTime(appointment.startsAt, appointment.timezone)}
                </p>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-1">
                  Clinician
                </p>
                <p className="font-bold text-blue-950">
                  {cleanProviderLabel(appointment.providerName)}
                </p>
              </div>
              {appointment.status === "requested" && appointment.holdExpiresAt && (
                <div className="sm:col-span-2 pt-3 border-t border-slate-200">
                  <p className="text-amber-900 font-medium">
                    {appointment.followUpRequired ||
                    appointment.holdStatus === "expired"
                      ? "This hold expired before review. Pick a new opening below or call (310) 642-5999."
                      : `Pending front-desk review. Hold expires ${formatLocalDateTime(appointment.holdExpiresAt, appointment.timezone)}.`}
                  </p>
                </div>
              )}
            </div>

            {showReschedule && (
              <div className="space-y-4 rounded-2xl border border-slate-200 bg-slate-50/50 p-5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-bold text-blue-950 text-base">
                    Choose a new opening
                  </h3>
                  <button
                    type="button"
                    onClick={() => setShowReschedule(false)}
                    className="text-xs font-bold text-slate-500 hover:text-blue-950 cursor-pointer"
                  >
                    Close
                  </button>
                </div>

                {slotsLoading ? (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                    {Array.from({ length: 6 }).map((_, idx) => (
                      <div
                        key={idx}
                        className="h-10 rounded-xl bg-slate-200/70 animate-pulse"
                      />
                    ))}
                  </div>
                ) : slots.length === 0 ? (
                  <p className="text-sm text-slate-600">
                    No online reschedule openings available right now. Please
                    call (310) 642-5999.
                  </p>
                ) : (
                  <>
                    <div className="flex flex-wrap gap-2">
                      {slotDays.slice(0, 7).map((day) => (
                        <button
                          key={day}
                          type="button"
                          onClick={() => {
                            setSelectedDay(day);
                            setPickedStart("");
                          }}
                          className={`rounded-xl px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                            selectedDay === day
                              ? "bg-[#051A44] text-white"
                              : "bg-white border border-slate-200 text-[#041434] hover:border-[#0055D4]"
                          }`}
                        >
                          {formatShortDate(day)}
                        </button>
                      ))}
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 max-h-56 overflow-y-auto pr-1">
                      {slotsForDay.map((s) => (
                        <button
                          key={s.startsAt}
                          type="button"
                          onClick={() => setPickedStart(s.startsAt)}
                          className={`h-10 rounded-xl border px-3 text-xs font-bold transition-colors tabular-nums cursor-pointer ${
                            pickedStart === s.startsAt
                              ? "border-[#38BDF8] bg-[#38BDF8] text-[#041434]"
                              : "border-slate-200 bg-white text-[#041434] hover:border-[#0055D4]"
                          }`}
                        >
                          {s.localTimeLabel}
                        </button>
                      ))}
                    </div>

                    <div className="flex flex-wrap gap-3 pt-2">
                      <button
                        type="button"
                        disabled={!pickedStart || actionBusy}
                        onClick={handleRescheduleConfirm}
                        className="h-10 rounded-full bg-[#38BDF8] px-6 text-sm font-extrabold text-[#041434] hover:bg-[#7DD3FC] disabled:opacity-50 cursor-pointer"
                      >
                        {actionBusy ? "Saving..." : "Confirm New Time"}
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowReschedule(false)}
                        className="h-10 rounded-full border border-slate-300 bg-white px-5 text-sm font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                      >
                        Keep Current Time
                      </button>
                    </div>
                  </>
                )}
              </div>
            )}

            {confirmingCancel && (
              <div className="rounded-2xl border border-rose-200 bg-rose-50 p-5 space-y-3">
                <p className="text-sm font-bold text-rose-950">
                  Cancel this appointment?
                </p>
                <p className="text-xs text-rose-800">
                  This releases your time slot immediately.
                </p>
                <div className="flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    disabled={actionBusy}
                    onClick={handleCancelAppointment}
                    className="h-10 rounded-full bg-rose-600 px-5 text-xs font-bold text-white hover:bg-rose-700 disabled:opacity-50 cursor-pointer"
                  >
                    {actionBusy ? "Cancelling..." : "Yes, Cancel Visit"}
                  </button>
                  <button
                    type="button"
                    disabled={actionBusy}
                    onClick={() => setConfirmingCancel(false)}
                    className="h-10 rounded-full border border-slate-300 bg-white px-5 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    Keep Visit
                  </button>
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => {
                  setAppointment(null);
                  setSessionToken("");
                  setError(null);
                  setNotice(null);
                  setConfirmingCancel(false);
                }}
                className="text-sm font-semibold text-slate-600 hover:text-blue-950 underline underline-offset-4 cursor-pointer"
              >
                Look up another visit
              </button>

              <div className="flex flex-wrap gap-3">
                {appointment.canReschedule && !showReschedule && (
                  <button
                    type="button"
                    disabled={actionBusy}
                    onClick={openReschedule}
                    className="h-11 rounded-full bg-[#38BDF8] px-6 text-sm font-extrabold text-[#041434] hover:bg-[#7DD3FC] transition-colors cursor-pointer"
                  >
                    Reschedule
                  </button>
                )}
                {appointment.canCancel && !confirmingCancel && (
                  <button
                    type="button"
                    disabled={actionBusy}
                    onClick={() => setConfirmingCancel(true)}
                    className="h-11 rounded-full border-2 border-rose-200 bg-white px-6 text-sm font-bold text-rose-700 hover:bg-rose-50 transition-colors disabled:opacity-50 cursor-pointer"
                  >
                    Cancel Visit
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Scheduling Help */}
      <aside className="lg:col-span-5 space-y-5">
        <div className="rounded-3xl border border-slate-200/80 bg-white p-6 sm:p-7 shadow-xs space-y-5">
          <div>
            <h3 className="text-lg font-bold text-blue-950">
              Rescheduling &amp; Cancellations
            </h3>
          </div>

          <ul className="space-y-3 text-sm text-slate-600">
            <li className="flex items-start gap-2.5">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-cyan-500" />
              <span>
                Confirmation codes begin with{" "}
                <strong className="font-mono text-blue-950">CCF-</strong>.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-cyan-500" />
              <span>
                Routine visits reschedule directly into available clinic slots.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-cyan-500" />
              <span>
                For same-day changes, please call our front desk.
              </span>
            </li>
          </ul>

          <div className="rounded-2xl bg-[#051A44] p-5 text-white space-y-3">
            <p className="text-xs font-bold uppercase tracking-wider text-[#38BDF8]">
              Front Desk Assistance
            </p>
            <p className="text-sm text-blue-100 leading-relaxed">
              5859 Uplander Way, Culver City, CA 90230 &middot; Mon–Fri, 8:00 AM
              – 5:00 PM
            </p>
            <a
              href="tel:+13106425999"
              className="inline-flex h-10 items-center justify-center rounded-full bg-[#38BDF8] px-5 text-sm font-extrabold text-[#041434] hover:bg-[#7DD3FC] transition-colors"
            >
              Call (310) 642-5999
            </a>
          </div>
        </div>
      </aside>
    </div>
  );
}
