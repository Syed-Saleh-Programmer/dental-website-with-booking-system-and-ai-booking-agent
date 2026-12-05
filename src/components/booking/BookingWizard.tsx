"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";

interface ServiceItem {
  id: string;
  serviceKey: string;
  name: string;
  category: string;
  bookingMode: "auto_confirm" | "staff_review";
  durationMinutes: number;
  minNoticeMinutes: number;
  sanityServiceSlug: string | null;
}

interface ProviderItem {
  id: string;
  slug: string;
  displayName: string;
  credentials: string;
  specialty: string;
  languages: string[];
}

interface SlotItem {
  startsAt: string;
  endsAt: string;
  localDate: string;
  localTimeLabel: string;
  bookingMode: "auto_confirm" | "staff_review";
  estimatedHoldExpiresAt: string | null;
  availableProviderCount: number;
}

interface BookingResult {
  referenceCode: string;
  status: "confirmed" | "requested";
  bookingMode: "auto_confirm" | "staff_review";
  serviceName: string;
  startsAt: string;
  endsAt: string;
  timezone: string;
  holdExpiresAt: string | null;
  managementToken: string;
}

const PREFILL_STORAGE_KEY = "ccfdc_booking_prefill";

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

function formatDateTab(localDate: string): string {
  const [y, m, d] = localDate.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  return new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(dt);
}

export default function BookingWizard({
  initialServiceKey,
}: {
  initialServiceKey?: string;
}) {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [loadingCatalog, setLoadingCatalog] = useState(true);
  const [catalogError, setCatalogError] = useState<string | null>(null);
  const [onlineBookingEnabled, setOnlineBookingEnabled] = useState(true);
  const [timezone, setTimezone] = useState("America/Los_Angeles");
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [providers, setProviders] = useState<ProviderItem[]>([]);

  const [selectedServiceKey, setSelectedServiceKey] = useState(
    initialServiceKey ?? ""
  );
  const [selectedProviderId, setSelectedProviderId] = useState<string>("");

  const [slotsLoading, setSlotsLoading] = useState(false);
  const [slotsError, setSlotsError] = useState<string | null>(null);
  const [slots, setSlots] = useState<SlotItem[]>([]);
  const [selectedDate, setSelectedDate] = useState<string>("");
  const [selectedSlot, setSelectedSlot] = useState<SlotItem | null>(null);

  const [patient, setPatient] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    preferredLanguage: "en" as "en" | "es" | "pt",
    patientNotes: "",
  });

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [idempotencyKey, setIdempotencyKey] = useState<string>("");
  const [bookingResult, setBookingResult] = useState<BookingResult | null>(null);

  // Load non-URL prefill (from homepage hero quick-book) once on mount
  useEffect(() => {
    try {
      const raw = window.sessionStorage.getItem(PREFILL_STORAGE_KEY);
      if (raw) {
        window.sessionStorage.removeItem(PREFILL_STORAGE_KEY);
        const parsed = JSON.parse(raw) as {
          fullName?: string;
          phone?: string;
          serviceKey?: string;
          preferredDate?: string;
        };
        if (parsed.fullName) {
          const parts = parsed.fullName.trim().split(/\s+/);
          setPatient((prev) => ({
            ...prev,
            firstName: prev.firstName || parts[0] || "",
            lastName: prev.lastName || parts.slice(1).join(" ") || "",
            phone: prev.phone || parsed.phone || "",
          }));
        } else if (parsed.phone) {
          setPatient((prev) => ({ ...prev, phone: prev.phone || parsed.phone || "" }));
        }
        if (parsed.serviceKey && !initialServiceKey) {
          setSelectedServiceKey(parsed.serviceKey);
        }
        if (parsed.preferredDate) {
          setSelectedDate(parsed.preferredDate);
        }
      }
    } catch {
      // Ignore storage access errors
    }
  }, [initialServiceKey]);

  useEffect(() => {
    let active = true;
    async function loadCatalog() {
      setLoadingCatalog(true);
      setCatalogError(null);
      try {
        const res = await fetch("/api/booking/services", { cache: "no-store" });
        const json = await res.json();
        if (!res.ok || !json.ok) {
          throw new Error(json.message || "Unable to load clinic services.");
        }
        if (!active) return;
        setTimezone(json.clinic.timezone);
        setOnlineBookingEnabled(json.clinic.onlineBookingEnabled);
        setServices(json.services);
        setProviders(json.providers);

        if (initialServiceKey) {
          const match = (json.services as ServiceItem[]).find(
            (s) =>
              s.serviceKey === initialServiceKey ||
              s.sanityServiceSlug === initialServiceKey
          );
          if (match) {
            setSelectedServiceKey(match.serviceKey);
          } else if (json.services.length > 0) {
            setSelectedServiceKey(json.services[0].serviceKey);
          }
        } else if (json.services.length > 0) {
          setSelectedServiceKey((prev) => prev || json.services[0].serviceKey);
        }
      } catch (err) {
        if (!active) return;
        setCatalogError(
          err instanceof Error ? err.message : "Unable to load clinic services."
        );
      } finally {
        if (active) setLoadingCatalog(false);
      }
    }
    loadCatalog();
    return () => {
      active = false;
    };
  }, [initialServiceKey]);

  const selectedService = useMemo(
    () => services.find((s) => s.serviceKey === selectedServiceKey) ?? null,
    [services, selectedServiceKey]
  );

  const loadSlots = useCallback(async () => {
    if (!selectedServiceKey) return;
    setSlotsLoading(true);
    setSlotsError(null);
    try {
      const qs = new URLSearchParams({ serviceKey: selectedServiceKey });
      if (selectedProviderId) qs.set("providerId", selectedProviderId);
      const res = await fetch(`/api/booking/slots?${qs.toString()}`, {
        cache: "no-store",
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        throw new Error(json.message || "Unable to fetch available times.");
      }
      const nextSlots = json.slots as SlotItem[];
      setSlots(nextSlots);
      const dates = Array.from(new Set(nextSlots.map((s) => s.localDate)));
      setSelectedDate((prev) => (prev && dates.includes(prev) ? prev : dates[0] ?? ""));
      setSelectedSlot(null);
    } catch (err) {
      setSlotsError(
        err instanceof Error ? err.message : "Unable to fetch available times."
      );
    } finally {
      setSlotsLoading(false);
    }
  }, [selectedServiceKey, selectedProviderId]);

  useEffect(() => {
    if (step === 2 && selectedServiceKey) {
      loadSlots();
    }
  }, [step, selectedServiceKey, selectedProviderId, loadSlots]);

  const availableDates = useMemo(
    () => Array.from(new Set(slots.map((s) => s.localDate))),
    [slots]
  );

  const slotsForDate = useMemo(
    () => slots.filter((s) => s.localDate === selectedDate),
    [slots, selectedDate]
  );

  const handleGoToStep2 = () => {
    if (!selectedServiceKey) return;
    setSubmitError(null);
    setStep(2);
  };

  const handleGoToStep3 = () => {
    if (!selectedSlot) return;
    setSubmitError(null);
    setIdempotencyKey(
      typeof crypto !== "undefined" && crypto.randomUUID
        ? `web-${crypto.randomUUID()}`
        : `web-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
    );
    setStep(3);
  };

  const handleSubmitBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedService || !selectedSlot) return;
    setSubmitting(true);
    setSubmitError(null);

    try {
      const res = await fetch("/api/booking/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          serviceKey: selectedService.serviceKey,
          startsAt: selectedSlot.startsAt,
          source: "website",
          idempotencyKey:
            idempotencyKey ||
            `web-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`,
          providerId: selectedProviderId || null,
          patientNotes: patient.patientNotes,
          patient: {
            firstName: patient.firstName,
            lastName: patient.lastName,
            email: patient.email,
            phone: patient.phone,
            preferredLanguage: patient.preferredLanguage,
          },
        }),
      });

      const json = await res.json();
      if (!res.ok || !json.ok) {
        if (json.code === "SLOT_CONFLICT" || json.code === "HOLD_WINDOW_PASSED") {
          setSubmitError(
            json.message ||
              "That time was just taken. Please pick another available slot."
          );
          await loadSlots();
          setStep(2);
          return;
        }
        throw new Error(json.message || "Could not complete your booking.");
      }

      const result = json.booking as BookingResult;
      try {
        window.sessionStorage.setItem(
          "ccfdc_last_booking",
          JSON.stringify({
            referenceCode: result.referenceCode,
            managementToken: result.managementToken,
          })
        );
      } catch {
        // Ignore storage failures
      }
      setBookingResult(result);
      setStep(4);
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : "Could not complete your booking."
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingCatalog) {
    return (
      <div className="bg-white rounded-3xl p-8 sm:p-12 border border-slate-100 text-center">
        <p className="text-slate-500 font-medium">Loading available dental services...</p>
      </div>
    );
  }

  if (catalogError) {
    return (
      <div className="bg-white rounded-3xl p-8 sm:p-12 border border-red-100">
        <h2 className="text-xl font-bold text-blue-950 mb-2">
          Online scheduling is temporarily unavailable
        </h2>
        <p className="text-slate-600 mb-6">{catalogError}</p>
        <div className="flex flex-wrap gap-4">
          <a
            href="tel:+13106425999"
            className="inline-flex items-center justify-center rounded-full bg-cyan-500 px-6 py-3 text-sm font-bold text-white hover:bg-cyan-600 transition-colors"
          >
            Call (310) 642-5999
          </a>
          <Link
            href="/contact"
            className="inline-flex items-center justify-center rounded-full border-2 border-slate-200 px-6 py-3 text-sm font-bold text-blue-950 hover:border-cyan-500 transition-colors"
          >
            Request a Callback
          </Link>
        </div>
      </div>
    );
  }

  if (!onlineBookingEnabled) {
    return (
      <div className="bg-white rounded-3xl p-8 sm:p-12 border border-slate-100">
        <h2 className="text-2xl font-bold text-blue-950 mb-3">
          Online booking is currently paused
        </h2>
        <p className="text-slate-600 mb-6">
          Our team is happy to schedule your visit by phone or callback request.
        </p>
        <div className="flex flex-wrap gap-4">
          <a
            href="tel:+13106425999"
            className="inline-flex items-center justify-center rounded-full bg-cyan-500 px-6 py-3 text-sm font-bold text-white hover:bg-cyan-600 transition-colors"
          >
            Call (310) 642-5999
          </a>
          <Link
            href="/contact"
            className="inline-flex items-center justify-center rounded-full border-2 border-slate-200 px-6 py-3 text-sm font-bold text-blue-950 hover:border-cyan-500 transition-colors"
          >
            Request a Callback
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-3xl p-6 sm:p-10 lg:p-12 border border-slate-100">
      {/* Progress Indicator */}
      {step < 4 && (
        <nav aria-label="Booking progress" className="mb-8">
          <ol className="grid grid-cols-3 gap-3 text-xs sm:text-sm font-bold">
            {[
              { num: 1, label: "1. Service" },
              { num: 2, label: "2. Date & Time" },
              { num: 3, label: "3. Your Details" },
            ].map((item) => {
              const active = step === item.num;
              const done = step > item.num;
              return (
                <li
                  key={item.num}
                  className={`rounded-2xl px-4 py-3 text-center transition-colors ${
                    active
                      ? "bg-blue-950 text-white"
                      : done
                        ? "bg-cyan-50 text-cyan-700"
                        : "bg-slate-50 text-slate-400"
                  }`}
                >
                  {item.label}
                </li>
              );
            })}
          </ol>
        </nav>
      )}

      {submitError && (
        <div
          role="alert"
          className="mb-6 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm font-medium text-amber-900"
        >
          {submitError}
        </div>
      )}

      {/* Step 1: Service & Provider */}
      {step === 1 && (
        <div className="space-y-8">
          <div>
            <h2 className="font-sans font-bold text-2xl sm:text-3xl text-blue-950 mb-2">
              Choose your visit type
            </h2>
            <p className="text-slate-500 text-sm sm:text-base">
              Routine checkups confirm immediately. Specialized cosmetic or TMJ
              consultations reserve your time while our team reviews.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            {services.map((service) => {
              const selected = service.serviceKey === selectedServiceKey;
              const isAuto = service.bookingMode === "auto_confirm";
              return (
                <button
                  key={service.id}
                  type="button"
                  onClick={() => setSelectedServiceKey(service.serviceKey)}
                  aria-pressed={selected}
                  className={`text-left rounded-2xl p-5 border-2 transition-all ${
                    selected
                      ? "border-cyan-500 bg-cyan-50/40"
                      : "border-slate-100 bg-slate-50/60 hover:border-slate-200"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3 mb-2">
                    <span className="font-bold text-blue-950 text-base">
                      {service.name}
                    </span>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider ${
                        isAuto
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-blue-100 text-blue-900"
                      }`}
                    >
                      {isAuto ? "Instant Confirm" : "Staff Review"}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 font-medium">
                    {service.durationMinutes} min ·{" "}
                    {isAuto
                      ? "Confirmed right away"
                      : "Holds slot for clinic approval"}
                  </p>
                </button>
              );
            })}
          </div>

          <div>
            <label
              htmlFor="provider-preference"
              className="block text-sm font-bold text-blue-950 mb-2"
            >
              Provider preference (optional)
            </label>
            <select
              id="provider-preference"
              value={selectedProviderId}
              onChange={(e) => setSelectedProviderId(e.target.value)}
              className="w-full sm:w-80 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-blue-950 focus:border-cyan-500 focus:outline-none"
            >
              <option value="">First available provider</option>
              {providers.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.displayName}
                  {p.credentials ? `, ${p.credentials}` : ""}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-4 border-t border-slate-100">
            <Link
              href="/booking/manage"
              className="text-sm font-bold text-cyan-600 hover:text-cyan-700 underline underline-offset-4"
            >
              Already booked? Manage or reschedule
            </Link>
            <button
              type="button"
              onClick={handleGoToStep2}
              disabled={!selectedServiceKey}
              className="rounded-full bg-cyan-500 px-8 py-4 text-sm font-bold text-white hover:bg-cyan-600 transition-colors disabled:opacity-50"
            >
              See Available Times
            </button>
          </div>
        </div>
      )}

      {/* Step 2: Date & Time */}
      {step === 2 && selectedService && (
        <div className="space-y-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h2 className="font-sans font-bold text-2xl sm:text-3xl text-blue-950 mb-1">
                Select a time ({timezone === "America/Los_Angeles" ? "Pacific Time" : timezone})
              </h2>
              <p className="text-sm text-slate-500">
                {selectedService.name} ({selectedService.durationMinutes} min) ·{" "}
                {selectedService.bookingMode === "auto_confirm"
                  ? "Confirms automatically"
                  : "Reserves your time pending front-desk approval"}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setStep(1)}
              className="text-sm font-bold text-slate-500 hover:text-blue-950 underline underline-offset-4"
            >
              Change service
            </button>
          </div>

          {slotsLoading ? (
            <div className="py-12 text-center text-slate-500 font-medium">
              Checking live clinic schedule...
            </div>
          ) : slotsError ? (
            <div className="rounded-2xl border border-red-100 bg-red-50 p-6">
              <p className="text-sm font-medium text-red-800 mb-4">{slotsError}</p>
              <button
                type="button"
                onClick={loadSlots}
                className="rounded-full bg-blue-950 px-5 py-2.5 text-xs font-bold text-white"
              >
                Retry
              </button>
            </div>
          ) : availableDates.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-6">
              <h3 className="font-bold text-blue-950 mb-2">
                No online slots in the next 2 weeks
              </h3>
              <p className="text-sm text-slate-600 mb-4">
                Please call us at (310) 642-5999 or request a callback so our
                front desk can find an opening.
              </p>
              <Link
                href="/contact"
                className="inline-flex rounded-full bg-cyan-500 px-6 py-3 text-sm font-bold text-white hover:bg-cyan-600 transition-colors"
              >
                Request a Callback
              </Link>
            </div>
          ) : (
            <>
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
                  Available Dates
                </p>
                <div className="flex flex-wrap gap-2">
                  {availableDates.map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => {
                        setSelectedDate(d);
                        setSelectedSlot(null);
                      }}
                      className={`rounded-xl px-4 py-2.5 text-sm font-bold transition-colors ${
                        selectedDate === d
                          ? "bg-blue-950 text-white"
                          : "bg-slate-50 text-blue-950 hover:bg-cyan-50"
                      }`}
                    >
                      {formatDateTab(d)}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
                  Available Times on {selectedDate ? formatDateTab(selectedDate) : ""}
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {slotsForDate.map((slot) => {
                    const isPicked = selectedSlot?.startsAt === slot.startsAt;
                    return (
                      <button
                        key={slot.startsAt}
                        type="button"
                        onClick={() => setSelectedSlot(slot)}
                        className={`rounded-xl border-2 px-3 py-3 text-sm font-bold transition-all ${
                          isPicked
                            ? "border-cyan-500 bg-cyan-500 text-white"
                            : "border-slate-100 bg-white text-blue-950 hover:border-cyan-400"
                        }`}
                      >
                        {slot.localTimeLabel}
                      </button>
                    );
                  })}
                </div>
              </div>

              {selectedSlot?.bookingMode === "staff_review" &&
                selectedSlot.estimatedHoldExpiresAt && (
                  <div className="rounded-2xl bg-blue-50 border border-blue-100 p-4 text-sm text-blue-950">
                    <strong>Temporary Hold Policy:</strong> Submitting this
                    request reserves your time until{" "}
                    <strong>
                      {formatLocalDateTime(
                        selectedSlot.estimatedHoldExpiresAt,
                        timezone
                      )}
                    </strong>{" "}
                    while our front desk reviews and confirms.
                  </div>
                )}

              <div className="flex items-center justify-between pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="rounded-full border-2 border-slate-200 px-6 py-3 text-sm font-bold text-blue-950 hover:border-slate-300"
                >
                  Back
                </button>
                <button
                  type="button"
                  onClick={handleGoToStep3}
                  disabled={!selectedSlot}
                  className="rounded-full bg-cyan-500 px-8 py-3.5 text-sm font-bold text-white hover:bg-cyan-600 transition-colors disabled:opacity-50"
                >
                  Continue to Details
                </button>
              </div>
            </>
          )}
        </div>
      )}

      {/* Step 3: Patient Details & Review */}
      {step === 3 && selectedService && selectedSlot && (
        <form onSubmit={handleSubmitBooking} className="space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h2 className="font-sans font-bold text-2xl sm:text-3xl text-blue-950 mb-1">
                Your contact details
              </h2>
              <p className="text-sm text-slate-500">
                {selectedService.name} ·{" "}
                {formatLocalDateTime(selectedSlot.startsAt, timezone)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setStep(2)}
              className="text-sm font-bold text-slate-500 hover:text-blue-950 underline underline-offset-4"
            >
              Change time
            </button>
          </div>

          <div className="grid sm:grid-cols-2 gap-5">
            <div>
              <label
                htmlFor="booking-first-name"
                className="block text-sm font-bold text-blue-950 mb-2"
              >
                First Name *
              </label>
              <input
                id="booking-first-name"
                type="text"
                required
                value={patient.firstName}
                onChange={(e) =>
                  setPatient({ ...patient, firstName: e.target.value })
                }
                className="w-full rounded-xl border border-slate-200 px-4 py-3 text-blue-950 font-medium focus:border-cyan-500 focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="booking-last-name"
                className="block text-sm font-bold text-blue-950 mb-2"
              >
                Last Name *
              </label>
              <input
                id="booking-last-name"
                type="text"
                required
                value={patient.lastName}
                onChange={(e) =>
                  setPatient({ ...patient, lastName: e.target.value })
                }
                className="w-full rounded-xl border border-slate-200 px-4 py-3 text-blue-950 font-medium focus:border-cyan-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-5">
            <div>
              <label
                htmlFor="booking-email"
                className="block text-sm font-bold text-blue-950 mb-2"
              >
                Email Address *
              </label>
              <input
                id="booking-email"
                type="email"
                required
                value={patient.email}
                onChange={(e) =>
                  setPatient({ ...patient, email: e.target.value })
                }
                className="w-full rounded-xl border border-slate-200 px-4 py-3 text-blue-950 font-medium focus:border-cyan-500 focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="booking-phone"
                className="block text-sm font-bold text-blue-950 mb-2"
              >
                Phone Number *
              </label>
              <input
                id="booking-phone"
                type="tel"
                required
                value={patient.phone}
                onChange={(e) =>
                  setPatient({ ...patient, phone: e.target.value })
                }
                placeholder="(310) 555-0100"
                className="w-full rounded-xl border border-slate-200 px-4 py-3 text-blue-950 font-medium focus:border-cyan-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-5">
            <div>
              <label
                htmlFor="booking-language"
                className="block text-sm font-bold text-blue-950 mb-2"
              >
                Preferred Language
              </label>
              <select
                id="booking-language"
                value={patient.preferredLanguage}
                onChange={(e) =>
                  setPatient({
                    ...patient,
                    preferredLanguage: e.target.value as "en" | "es" | "pt",
                  })
                }
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-blue-950 font-medium focus:border-cyan-500 focus:outline-none"
              >
                <option value="en">English</option>
                <option value="es">Español (Spanish)</option>
                <option value="pt">Português (Portuguese)</option>
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="booking-notes"
              className="block text-sm font-bold text-blue-950 mb-2"
            >
              Visit notes (optional)
            </label>
            <textarea
              id="booking-notes"
              rows={3}
              value={patient.patientNotes}
              onChange={(e) =>
                setPatient({ ...patient, patientNotes: e.target.value })
              }
              placeholder="Share scheduling preferences or questions for the front desk (avoid entering sensitive medical history)."
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-blue-950 font-medium focus:border-cyan-500 focus:outline-none resize-none"
            />
          </div>

          <div className="flex items-center justify-between pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setStep(2)}
              disabled={submitting}
              className="rounded-full border-2 border-slate-200 px-6 py-3 text-sm font-bold text-blue-950 hover:border-slate-300"
            >
              Back
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-full bg-cyan-500 px-8 py-4 text-sm font-bold text-white hover:bg-cyan-600 transition-colors disabled:opacity-60"
            >
              {submitting
                ? "Submitting..."
                : selectedService.bookingMode === "auto_confirm"
                  ? "Confirm Appointment"
                  : "Request Appointment Hold"}
            </button>
          </div>
        </form>
      )}

      {/* Step 4: Confirmation / Request Received */}
      {step === 4 && bookingResult && (
        <div className="text-center py-4 space-y-6">
          <div className="w-16 h-16 mx-auto rounded-full bg-cyan-100 text-cyan-600 flex items-center justify-center">
            <svg
              className="w-8 h-8"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2.5}
                d="M5 13l4 4L19 7"
              />
            </svg>
          </div>

          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-cyan-600 mb-2">
              {bookingResult.status === "confirmed"
                ? "Appointment Confirmed"
                : "Request Received"}
            </p>
            <h2 className="font-sans font-bold text-3xl text-blue-950 mb-3">
              {bookingResult.status === "confirmed"
                ? "We look forward to seeing you."
                : "Your preferred slot is on hold."}
            </h2>
            <p className="text-slate-600 max-w-md mx-auto text-sm sm:text-base">
              {bookingResult.status === "confirmed"
                ? "Your appointment has been saved to our clinic calendar."
                : "Our front desk reviews specialized requests within 1 business day and before your hold deadline."}
            </p>
          </div>

          <div className="max-w-md mx-auto rounded-2xl bg-slate-50 border border-slate-200 p-6 text-left space-y-3 text-sm">
            <div className="flex justify-between gap-4">
              <span className="text-slate-500 font-medium">Reference</span>
              <span className="font-bold text-blue-950">
                {bookingResult.referenceCode}
              </span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-slate-500 font-medium">Service</span>
              <span className="font-bold text-blue-950 text-right">
                {bookingResult.serviceName}
              </span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-slate-500 font-medium">Date & Time</span>
              <span className="font-bold text-blue-950 text-right">
                {formatLocalDateTime(bookingResult.startsAt, bookingResult.timezone)}
              </span>
            </div>
            {bookingResult.holdExpiresAt && (
              <div className="flex justify-between gap-4 pt-2 border-t border-slate-200">
                <span className="text-slate-500 font-medium">Hold Deadline</span>
                <span className="font-bold text-amber-700 text-right">
                  {formatLocalDateTime(
                    bookingResult.holdExpiresAt,
                    bookingResult.timezone
                  )}
                </span>
              </div>
            )}
          </div>

          <div className="flex flex-wrap justify-center gap-4 pt-2">
            <Link
              href="/booking/manage"
              className="rounded-full bg-blue-950 px-7 py-3.5 text-sm font-bold text-white hover:bg-blue-900 transition-colors"
            >
              Manage or Reschedule Visit
            </Link>
            <Link
              href="/"
              className="rounded-full border-2 border-slate-200 px-7 py-3.5 text-sm font-bold text-blue-950 hover:border-cyan-500 transition-colors"
            >
              Return Home
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
