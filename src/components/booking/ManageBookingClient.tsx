"use client";

import { useEffect, useState } from "react";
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

export default function ManageBookingClient() {
  const [referenceCode, setReferenceCode] = useState("");
  const [contact, setContact] = useState("");
  const [sessionToken, setSessionToken] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [appointment, setAppointment] = useState<ManagedAppointment | null>(null);

  const [showReschedule, setShowReschedule] = useState(false);
  const [slots, setSlots] = useState<SlotItem[]>([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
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
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to find your appointment."
      );
    } finally {
      setLoading(false);
    }
  };

  // Auto-load recent session token if patient just booked in this browser tab
  useEffect(() => {
    try {
      const raw = window.sessionStorage.getItem("ccfdc_last_booking");
      if (raw) {
        const parsed = JSON.parse(raw) as {
          referenceCode?: string;
          managementToken?: string;
        };
        if (parsed.managementToken) {
          setSessionToken(parsed.managementToken);
          if (parsed.referenceCode) setReferenceCode(parsed.referenceCode);
          lookupByPayload({ token: parsed.managementToken });
        }
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  const handleLookupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSessionToken("");
    await lookupByPayload({ referenceCode, contact });
  };

  const openReschedule = async () => {
    if (!appointment) return;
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
      setSlots(json.slots as SlotItem[]);
      setPickedStart("");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load available times."
      );
    } finally {
      setSlotsLoading(false);
    }
  };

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
    <div className="space-y-8">
      {!appointment && (
        <form
          onSubmit={handleLookupSubmit}
          className="bg-white rounded-3xl p-8 sm:p-10 border border-slate-100 space-y-6"
        >
          <div>
            <h2 className="font-sans font-bold text-2xl text-blue-950 mb-2">
              Find your appointment
            </h2>
            <p className="text-sm text-slate-500">
              Enter your booking reference (for example, CCF-XXXXXX) and the
              email address or phone number used when booking.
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

          <div className="grid sm:grid-cols-2 gap-5">
            <div>
              <label
                htmlFor="manage-ref"
                className="block text-sm font-bold text-blue-950 mb-2"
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
                className="w-full rounded-xl border border-slate-200 px-4 py-3 text-blue-950 font-medium focus:border-cyan-500 focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="manage-contact"
                className="block text-sm font-bold text-blue-950 mb-2"
              >
                Email or Phone *
              </label>
              <input
                id="manage-contact"
                type="text"
                required
                value={contact}
                onChange={(e) => setContact(e.target.value)}
                placeholder="you@example.com or (310) 555-0100"
                className="w-full rounded-xl border border-slate-200 px-4 py-3 text-blue-950 font-medium focus:border-cyan-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <Link
              href="/book"
              className="text-sm font-bold text-cyan-600 hover:text-cyan-700 underline underline-offset-4"
            >
              Book a new appointment
            </Link>
            <button
              type="submit"
              disabled={loading}
              className="rounded-full bg-cyan-500 px-8 py-3.5 text-sm font-bold text-white hover:bg-cyan-600 transition-colors disabled:opacity-60"
            >
              {loading ? "Looking up..." : "View Appointment"}
            </button>
          </div>
        </form>
      )}

      {appointment && (
        <div className="bg-white rounded-3xl p-8 sm:p-10 border border-slate-100 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-6">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-cyan-600 mb-1">
                Reference {appointment.referenceCode}
              </p>
              <h2 className="font-sans font-bold text-2xl sm:text-3xl text-blue-950">
                {appointment.serviceName}
              </h2>
            </div>
            <span className="rounded-full bg-slate-100 px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-blue-950">
              {appointment.status.replace("_", " ")}
            </span>
          </div>

          {notice && (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-900">
              {notice}
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-800"
            >
              {error}
            </div>
          )}

          <div className="grid sm:grid-cols-2 gap-4 text-sm bg-slate-50 rounded-2xl p-6">
            <div>
              <p className="text-slate-500 mb-1">Scheduled Time</p>
              <p className="font-bold text-blue-950">
                {formatLocalDateTime(appointment.startsAt, appointment.timezone)}
              </p>
            </div>
            <div>
              <p className="text-slate-500 mb-1">Provider</p>
              <p className="font-bold text-blue-950">{appointment.providerName}</p>
            </div>
            {appointment.status === "requested" && appointment.holdExpiresAt && (
              <div className="sm:col-span-2 pt-3 border-t border-slate-200">
                <p className="text-amber-800 font-medium">
                  {appointment.followUpRequired || appointment.holdStatus === "expired"
                    ? "Your hold expired before confirmation. Please choose a fresh time below or call (310) 642-5999."
                    : `Pending front-desk review. Hold expires ${formatLocalDateTime(appointment.holdExpiresAt, appointment.timezone)}.`}
                </p>
              </div>
            )}
          </div>

          {showReschedule && (
            <div className="space-y-4 rounded-2xl border border-slate-200 p-6">
              <h3 className="font-bold text-blue-950">Pick a new time</h3>
              {slotsLoading ? (
                <p className="text-sm text-slate-500">Loading available slots...</p>
              ) : slots.length === 0 ? (
                <p className="text-sm text-slate-600">
                  No online reschedule slots available right now. Please call (310) 642-5999.
                </p>
              ) : (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 max-h-64 overflow-y-auto pr-1">
                    {slots.slice(0, 18).map((s) => (
                      <button
                        key={s.startsAt}
                        type="button"
                        onClick={() => setPickedStart(s.startsAt)}
                        className={`rounded-xl border px-3 py-2.5 text-left text-xs font-bold transition-colors ${
                          pickedStart === s.startsAt
                            ? "border-cyan-500 bg-cyan-500 text-white"
                            : "border-slate-200 bg-white text-blue-950 hover:border-cyan-400"
                        }`}
                      >
                        {s.localDate} · {s.localTimeLabel}
                      </button>
                    ))}
                  </div>
                  <div className="flex flex-wrap gap-3 pt-2">
                    <button
                      type="button"
                      disabled={!pickedStart || actionBusy}
                      onClick={handleRescheduleConfirm}
                      className="rounded-full bg-cyan-500 px-6 py-2.5 text-sm font-bold text-white hover:bg-cyan-600 disabled:opacity-50"
                    >
                      {actionBusy ? "Saving..." : "Confirm New Time"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowReschedule(false)}
                      className="rounded-full border border-slate-200 px-5 py-2.5 text-sm font-bold text-slate-600"
                    >
                      Close
                    </button>
                  </div>
                </>
              )}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
            <button
              type="button"
              onClick={() => {
                setAppointment(null);
                setSessionToken("");
                setError(null);
                setNotice(null);
              }}
              className="text-sm font-bold text-slate-500 hover:text-blue-950 underline underline-offset-4"
            >
              Look up another visit
            </button>

            <div className="flex flex-wrap gap-3">
              {appointment.canReschedule && !showReschedule && (
                <button
                  type="button"
                  disabled={actionBusy}
                  onClick={openReschedule}
                  className="rounded-full bg-blue-950 px-6 py-3 text-sm font-bold text-white hover:bg-blue-900 transition-colors"
                >
                  Reschedule
                </button>
              )}
              {appointment.canCancel && (
                <button
                  type="button"
                  disabled={actionBusy}
                  onClick={handleCancelAppointment}
                  className="rounded-full border-2 border-red-200 px-6 py-3 text-sm font-bold text-red-700 hover:bg-red-50 transition-colors disabled:opacity-50"
                >
                  Cancel Visit
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
