"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";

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
  icsDownloadUrl?: string;
  googleCalendarUrl?: string;
}

const PREFILL_STORAGE_KEY = "ccfdc_booking_prefill";

const INPUT_CLS =
  "h-11 w-full rounded-xl border border-slate-300 bg-white px-4 text-sm font-medium text-[#041434] placeholder:text-slate-400 transition focus:border-[#0055D4] focus:outline-none focus:ring-2 focus:ring-[#0055D4]/15";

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

function formatDateTabParts(localDate: string): {
  weekday: string;
  day: string;
  month: string;
  full: string;
} {
  const [y, m, d] = localDate.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  return {
    weekday: new Intl.DateTimeFormat("en-US", {
      weekday: "short",
      timeZone: "UTC",
    }).format(dt),
    day: new Intl.DateTimeFormat("en-US", {
      day: "numeric",
      timeZone: "UTC",
    }).format(dt),
    month: new Intl.DateTimeFormat("en-US", {
      month: "short",
      timeZone: "UTC",
    }).format(dt),
    full: new Intl.DateTimeFormat("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
      timeZone: "UTC",
    }).format(dt),
  };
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

  useEffect(() => {
    let active = true;
    async function loadCatalog() {
      let prefill: {
        fullName?: string;
        phone?: string;
        serviceKey?: string;
        preferredDate?: string;
      } | null = null;
      try {
        const raw = window.sessionStorage.getItem(PREFILL_STORAGE_KEY);
        if (raw) {
          window.sessionStorage.removeItem(PREFILL_STORAGE_KEY);
          prefill = JSON.parse(raw);
        }
      } catch {
        // Ignore storage access errors
      }

      try {
        const res = await fetch("/api/booking/services", { cache: "no-store" });
        const json = await res.json();
        if (!res.ok || !json.ok) {
          throw new Error(json.message || "Unable to load clinic services.");
        }
        if (!active) return;

        if (prefill?.fullName) {
          const parts = prefill.fullName.trim().split(/\s+/);
          setPatient((prev) => ({
            ...prev,
            firstName: prev.firstName || parts[0] || "",
            lastName: prev.lastName || parts.slice(1).join(" ") || "",
            phone: prev.phone || prefill.phone || "",
          }));
        } else if (prefill?.phone) {
          setPatient((prev) => ({
            ...prev,
            phone: prev.phone || prefill.phone || "",
          }));
        }
        if (prefill?.preferredDate) {
          setSelectedDate(prefill.preferredDate);
        }

        setTimezone(json.clinic.timezone);
        setOnlineBookingEnabled(json.clinic.onlineBookingEnabled);
        setServices(json.services);
        setProviders(json.providers);

        const targetKey =
          initialServiceKey || prefill?.serviceKey || "";
        if (targetKey) {
          const match = (json.services as ServiceItem[]).find(
            (s) =>
              s.serviceKey === targetKey ||
              s.sanityServiceSlug === targetKey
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
    void loadCatalog();
    return () => {
      active = false;
    };
  }, [initialServiceKey]);

  const selectedService = useMemo(
    () => services.find((s) => s.serviceKey === selectedServiceKey) ?? null,
    [services, selectedServiceKey]
  );

  const selectedProvider = useMemo(
    () => providers.find((p) => p.id === selectedProviderId) ?? null,
    [providers, selectedProviderId]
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
    void loadSlots();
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
      <div className="grid lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-8 bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-xs space-y-6">
          <div className="grid grid-cols-3 gap-3">
            <div className="h-11 rounded-2xl bg-slate-200/70 animate-pulse" />
            <div className="h-11 rounded-2xl bg-slate-100 animate-pulse" />
            <div className="h-11 rounded-2xl bg-slate-100 animate-pulse" />
          </div>
          <div className="space-y-2">
            <div className="h-7 w-56 rounded-lg bg-slate-200/70 animate-pulse" />
            <div className="h-4 w-80 max-w-full rounded-lg bg-slate-100 animate-pulse" />
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="h-28 rounded-2xl border border-slate-100 bg-slate-50 animate-pulse"
              />
            ))}
          </div>
        </div>
        <div className="lg:col-span-4 h-72 rounded-3xl bg-white border border-slate-200/80 p-6 animate-pulse" />
      </div>
    );
  }

  if (catalogError) {
    return (
      <div className="bg-white rounded-2xl p-8 sm:p-12 border border-red-200 max-w-2xl mx-auto">
        <h2 className="font-display font-bold uppercase text-2xl text-[#041434] mb-2">
          Online scheduling is temporarily unavailable
        </h2>
        <p className="text-[#334155] mb-6 text-sm sm:text-base">{catalogError}</p>
        <div className="flex flex-wrap gap-3">
          <a
            href="tel:+13106425999"
            className="inline-flex h-11 items-center justify-center rounded-full bg-[#38BDF8] px-6 text-sm font-extrabold text-[#041434] hover:bg-[#7DD3FC] transition-colors"
          >
            Call (310) 642-5999
          </a>
          <Link
            href="/contact"
            className="inline-flex h-11 items-center justify-center rounded-full border-2 border-[#041434] px-6 text-sm font-bold text-[#041434] hover:bg-[#041434] hover:text-white transition-colors"
          >
            Request a Callback
          </Link>
        </div>
      </div>
    );
  }

  if (!onlineBookingEnabled) {
    return (
      <div className="bg-white rounded-2xl p-8 sm:p-12 border border-slate-200 max-w-2xl mx-auto">
        <h2 className="font-display font-bold uppercase text-2xl text-[#041434] mb-3">
          Online booking is currently paused
        </h2>
        <p className="text-[#334155] mb-6 text-sm sm:text-base">
          Please call us at (310) 642-5999 or request a callback.
        </p>
        <div className="flex flex-wrap gap-3">
          <a
            href="tel:+13106425999"
            className="inline-flex h-11 items-center justify-center rounded-full bg-[#38BDF8] px-6 text-sm font-extrabold text-[#041434] hover:bg-[#7DD3FC] transition-colors"
          >
            Call (310) 642-5999
          </a>
          <Link
            href="/contact"
            className="inline-flex h-11 items-center justify-center rounded-full border-2 border-[#041434] px-6 text-sm font-bold text-[#041434] hover:bg-[#041434] hover:text-white transition-colors"
          >
            Request a Callback
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="grid lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-9 bg-white rounded-2xl p-5 sm:p-6 lg:p-7 border border-slate-200">
        {step < 4 && (
          <nav aria-label="Booking progress" className="mb-5">
            <ol className="grid grid-cols-3 gap-2.5">
              {[
                { num: 1 as const, label: "Service" },
                { num: 2 as const, label: "Date & Time" },
                { num: 3 as const, label: "Your Details" },
              ].map((item) => {
                const active = step === item.num;
                const done = step > item.num;
                const clickable = done && step < 4;
                return (
                  <li key={item.num}>
                    <button
                      type="button"
                      disabled={!clickable}
                      onClick={() => clickable && setStep(item.num)}
                      className={`w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-left transition-all border ${
                        active
                          ? "bg-[#051A44] border-[#051A44] text-white"
                          : done
                            ? "bg-[#EFF6FF] border-[#BFDBFE] text-[#041434] hover:bg-[#DBEAFE] cursor-pointer"
                            : "bg-slate-50 border-slate-200 text-slate-400 cursor-default"
                      }`}
                    >
                      <span
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-extrabold ${
                          active
                            ? "bg-[#38BDF8] text-[#041434]"
                            : done
                              ? "bg-[#0055D4] text-white"
                              : "bg-slate-200 text-slate-600"
                        }`}
                      >
                        {done ? <Check className="w-3 h-3 stroke-[3]" /> : item.num}
                      </span>
                      <span className="text-xs sm:text-sm font-bold truncate">
                        {item.label}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </nav>
        )}

        {submitError && (
          <div
            role="alert"
            className="mb-4 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-sm font-medium text-amber-900"
          >
            {submitError}
          </div>
        )}

        {/* Step 1: Service & Provider */}
        {step === 1 && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="font-display font-bold uppercase text-2xl sm:text-3xl text-[#041434]">
                Choose a service
              </h2>
              <p className="text-slate-600 text-xs sm:text-sm">
                Routine checkups confirm immediately; consultations hold for review.
              </p>
            </div>

            <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-3">
              {services.map((service) => {
                const selected = service.serviceKey === selectedServiceKey;
                const isAuto = service.bookingMode === "auto_confirm";
                return (
                  <button
                    key={service.id}
                    type="button"
                    onClick={() => setSelectedServiceKey(service.serviceKey)}
                    aria-pressed={selected}
                    className={`flex flex-col justify-between h-full text-left rounded-xl p-3.5 border-2 transition-all cursor-pointer ${
                      selected
                        ? "border-[#0055D4] bg-[#EFF6FF]"
                        : "border-slate-200 bg-white hover:border-[#0055D4]/50 hover:bg-slate-50"
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span
                          className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                            isAuto
                              ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                              : "bg-blue-50 text-blue-900 border border-blue-200"
                          }`}
                        >
                          {isAuto ? "Instant" : "Review"}
                        </span>

                        <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-semibold text-slate-700 tabular-nums">
                          {service.durationMinutes}m
                        </span>
                      </div>

                      <h3 className="font-bold text-[#041434] text-sm leading-snug">
                        {service.name}
                      </h3>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="pt-3 border-t border-slate-100">
              <div className="flex items-center justify-between gap-2 mb-2.5">
                <label className="text-xs font-bold uppercase tracking-wider text-[#041434]">
                  Provider Preference (Optional)
                </label>
              </div>

              <div className="grid sm:grid-cols-3 gap-2.5">
                <button
                  type="button"
                  onClick={() => setSelectedProviderId("")}
                  aria-pressed={selectedProviderId === ""}
                  className={`rounded-xl border-2 px-3.5 py-2.5 text-left transition-all cursor-pointer ${
                    selectedProviderId === ""
                      ? "border-[#0055D4] bg-[#EFF6FF]"
                      : "border-slate-200 bg-white hover:border-[#0055D4]/50"
                  }`}
                >
                  <p className="text-xs font-bold text-[#041434]">First Available</p>
                  <p className="text-[11px] text-slate-600">
                    Earliest open clinician
                  </p>
                </button>

                {providers.map((p) => {
                  const isPicked = selectedProviderId === p.id;
                  const cleanName = cleanProviderLabel(p.displayName);
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setSelectedProviderId(p.id)}
                      aria-pressed={isPicked}
                      className={`rounded-xl border-2 px-3.5 py-2.5 text-left transition-all cursor-pointer ${
                        isPicked
                          ? "border-[#0055D4] bg-[#EFF6FF]"
                          : "border-slate-200 bg-white hover:border-[#0055D4]/50"
                      }`}
                    >
                      <p className="text-xs font-bold text-[#041434] truncate">
                        {cleanName}
                        {p.credentials ? `, ${p.credentials}` : ""}
                      </p>
                      <p className="text-[11px] text-slate-600 truncate">
                        {p.specialty || "General Care"}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-4 border-t border-slate-100">
              <Link
                href="/booking/manage"
                className="text-xs sm:text-sm font-semibold text-[#0055D4] hover:text-[#041434] underline underline-offset-4"
              >
                Already booked? Manage visit
              </Link>
              <button
                type="button"
                onClick={handleGoToStep2}
                disabled={!selectedServiceKey}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-full bg-[#38BDF8] px-7 text-sm font-extrabold text-[#041434] hover:bg-[#7DD3FC] transition-colors disabled:opacity-50 cursor-pointer"
              >
                <span>See Available Times</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Step 2: Date & Time (Side-by-Side to Fit Viewport) */}
        {step === 2 && selectedService && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="font-display font-bold uppercase text-2xl sm:text-3xl text-[#041434]">
                  Select a date and time
                </h2>
                <p className="text-xs sm:text-sm text-slate-600">
                  {timezone === "America/Los_Angeles" ? "Pacific Time (PT)" : timezone}{" "}
                  &middot; {selectedService.durationMinutes} min
                </p>
              </div>
              <button
                type="button"
                onClick={() => setStep(1)}
                className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#0055D4] hover:text-[#041434] cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Change service</span>
              </button>
            </div>

            {slotsLoading ? (
              <div className="grid lg:grid-cols-12 gap-5 py-2">
                <div className="lg:col-span-5 grid grid-cols-3 gap-2">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <div
                      key={i}
                      className="h-16 rounded-xl bg-slate-100 animate-pulse"
                    />
                  ))}
                </div>
                <div className="lg:col-span-7 grid grid-cols-3 gap-2.5">
                  {Array.from({ length: 9 }).map((_, i) => (
                    <div
                      key={i}
                      className="h-10 rounded-xl bg-slate-100 animate-pulse"
                    />
                  ))}
                </div>
              </div>
            ) : slotsError ? (
              <div className="rounded-2xl border border-red-200 bg-red-50 p-6">
                <p className="text-sm font-semibold text-red-800 mb-4">{slotsError}</p>
                <button
                  type="button"
                  onClick={loadSlots}
                  className="h-10 rounded-full bg-[#051A44] px-5 text-xs font-bold text-white cursor-pointer"
                >
                  Retry
                </button>
              </div>
            ) : availableDates.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-6 space-y-4">
                <h3 className="font-bold text-[#041434] text-base">
                  No online openings in the next 14 days
                </h3>
                <p className="text-sm text-slate-600">
                  Please call us at (310) 642-5999 or request a callback.
                </p>
                <Link
                  href="/contact"
                  className="inline-flex h-10 items-center rounded-full bg-[#38BDF8] px-6 text-sm font-extrabold text-[#041434] hover:bg-[#7DD3FC] transition-colors"
                >
                  Request a Callback
                </Link>
              </div>
            ) : (
              <>
                <div className="grid lg:grid-cols-12 gap-5 items-start">
                  <div className="lg:col-span-5">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2">
                      1. Pick Date
                    </p>
                    <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-3 gap-2 max-h-64 overflow-y-auto pr-1">
                      {availableDates.map((d) => {
                        const parts = formatDateTabParts(d);
                        const active = selectedDate === d;
                        return (
                          <button
                            key={d}
                            type="button"
                            onClick={() => {
                              setSelectedDate(d);
                              setSelectedSlot(null);
                            }}
                            className={`rounded-xl border p-2 text-center transition-all cursor-pointer ${
                              active
                                ? "bg-[#051A44] border-[#051A44] text-white"
                                : "bg-white border-slate-200 text-[#041434] hover:border-[#0055D4]"
                            }`}
                          >
                            <span
                              className={`block text-[10px] font-bold uppercase ${
                                active ? "text-[#38BDF8]" : "text-slate-500"
                              }`}
                            >
                              {parts.weekday}
                            </span>
                            <span className="block text-base font-bold leading-tight tabular-nums">
                              {parts.day}
                            </span>
                            <span
                              className={`block text-[10px] font-semibold ${
                                active ? "text-blue-200" : "text-slate-600"
                              }`}
                            >
                              {parts.month}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="lg:col-span-7">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2">
                      2. Available Times &middot;{" "}
                      {selectedDate ? formatDateTabParts(selectedDate).full : ""}
                    </p>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-64 overflow-y-auto pr-1">
                      {slotsForDate.map((slot) => {
                        const isPicked = selectedSlot?.startsAt === slot.startsAt;
                        return (
                          <button
                            key={slot.startsAt}
                            type="button"
                            onClick={() => setSelectedSlot(slot)}
                            className={`h-10 rounded-xl border-2 px-2.5 text-xs sm:text-sm font-bold transition-all tabular-nums cursor-pointer ${
                              isPicked
                                ? "border-[#38BDF8] bg-[#38BDF8] text-[#041434]"
                                : "border-slate-200 bg-white text-[#041434] hover:border-[#0055D4] hover:bg-[#EFF6FF]"
                            }`}
                          >
                            {slot.localTimeLabel}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {selectedSlot?.bookingMode === "staff_review" &&
                  selectedSlot.estimatedHoldExpiresAt && (
                    <div className="rounded-xl bg-[#EFF6FF] border border-[#BFDBFE] px-4 py-3 text-xs sm:text-sm text-[#041434]">
                      Submitting places a hold until{" "}
                      <strong>
                        {formatLocalDateTime(
                          selectedSlot.estimatedHoldExpiresAt,
                          timezone
                        )}
                      </strong>{" "}
                      while our team reviews.
                    </div>
                  )}

                <div className="flex items-center justify-between pt-4 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="inline-flex h-10 items-center gap-1.5 rounded-full border-2 border-[#041434] bg-white px-5 text-xs sm:text-sm font-bold text-[#041434] hover:bg-[#041434] hover:text-white transition-colors cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>Back</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleGoToStep3}
                    disabled={!selectedSlot}
                    className="inline-flex h-10 items-center gap-2 rounded-full bg-[#38BDF8] px-7 text-sm font-extrabold text-[#041434] hover:bg-[#7DD3FC] transition-colors disabled:opacity-50 cursor-pointer"
                  >
                    <span>Continue</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </>
            )}
          </div>
        )}

        {/* Step 3: Patient Details */}
        {step === 3 && selectedService && selectedSlot && (
          <form onSubmit={handleSubmitBooking} className="space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h2 className="font-display font-bold uppercase text-3xl text-[#041434]">
                  Patient details
                </h2>
                <p className="text-sm text-slate-600 mt-1">
                  Enter your contact details for confirmation updates.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setStep(2)}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-cyan-700 hover:text-cyan-800 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Change time</span>
              </button>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="booking-first-name"
                  className="block text-xs font-bold uppercase tracking-wide text-slate-700 mb-1.5"
                >
                  First Name *
                </label>
                <input
                  id="booking-first-name"
                  type="text"
                  required
                  placeholder="Jane"
                  value={patient.firstName}
                  onChange={(e) =>
                    setPatient({ ...patient, firstName: e.target.value })
                  }
                  className={INPUT_CLS}
                />
              </div>
              <div>
                <label
                  htmlFor="booking-last-name"
                  className="block text-xs font-bold uppercase tracking-wide text-slate-700 mb-1.5"
                >
                  Last Name *
                </label>
                <input
                  id="booking-last-name"
                  type="text"
                  required
                  placeholder="Doe"
                  value={patient.lastName}
                  onChange={(e) =>
                    setPatient({ ...patient, lastName: e.target.value })
                  }
                  className={INPUT_CLS}
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="booking-email"
                  className="block text-xs font-bold uppercase tracking-wide text-slate-700 mb-1.5"
                >
                  Email Address *
                </label>
                <input
                  id="booking-email"
                  type="email"
                  required
                  placeholder="jane@example.com"
                  value={patient.email}
                  onChange={(e) =>
                    setPatient({ ...patient, email: e.target.value })
                  }
                  className={INPUT_CLS}
                />
              </div>
              <div>
                <label
                  htmlFor="booking-phone"
                  className="block text-xs font-bold uppercase tracking-wide text-slate-700 mb-1.5"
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
                  className={INPUT_CLS}
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="booking-language"
                className="block text-xs font-bold uppercase tracking-wide text-slate-700 mb-1.5"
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
                className={`${INPUT_CLS} sm:max-w-xs`}
              >
                <option value="en">English</option>
                <option value="es">Español (Spanish)</option>
                <option value="pt">Português (Portuguese)</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="booking-notes"
                className="block text-xs font-bold uppercase tracking-wide text-slate-700 mb-1.5"
              >
                Notes (optional)
              </label>
              <textarea
                id="booking-notes"
                rows={3}
                value={patient.patientNotes}
                onChange={(e) =>
                  setPatient({ ...patient, patientNotes: e.target.value })
                }
                placeholder="Scheduling preferences or questions for the front desk..."
                className="w-full rounded-xl border border-slate-200 bg-white p-3.5 text-sm font-medium text-blue-950 placeholder:text-slate-400 focus:border-cyan-600 focus:outline-none focus:ring-2 focus:ring-cyan-500/15 resize-none"
              />
            </div>

            <div className="flex items-center justify-between pt-5 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setStep(2)}
                disabled={submitting}
                className="inline-flex h-11 items-center gap-1.5 rounded-full border border-slate-300 bg-white px-6 text-sm font-bold text-blue-950 hover:bg-slate-50 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back</span>
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="h-11 rounded-full bg-[#38BDF8] px-8 text-sm font-extrabold text-[#041434] hover:bg-[#7DD3FC] transition-colors disabled:opacity-60 cursor-pointer"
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

        {/* Step 4: Confirmation Receipt */}
        {step === 4 && bookingResult && (
          <div className="py-4 space-y-6">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 shrink-0 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                <Check className="w-7 h-7 stroke-[2.5]" />
              </div>
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-cyan-700">
                  {bookingResult.status === "confirmed"
                    ? "Appointment Confirmed"
                    : "Hold Requested"}
                </p>
                <h2 className="font-sans font-bold text-2xl sm:text-3xl text-blue-950 mt-0.5">
                  {bookingResult.status === "confirmed"
                    ? "Your visit is booked."
                    : "Your preferred slot is held."}
                </h2>
              </div>
            </div>

            <p className="text-slate-600 text-sm sm:text-base">
              {bookingResult.status === "confirmed"
                ? "Your appointment is on our schedule. Save your reference code to reschedule or cancel anytime."
                : "Our team reviews requests within 1 business day and before the hold expires."}
            </p>

            <div className="rounded-2xl bg-slate-50 border border-slate-200 p-6 space-y-3.5 text-sm">
              <div className="flex items-center justify-between gap-4">
                <span className="text-slate-600 font-medium">Reference Code</span>
                <span className="rounded-lg bg-white border border-slate-200 px-3 py-1 font-mono font-bold text-blue-950">
                  {bookingResult.referenceCode}
                </span>
              </div>
              <div className="flex items-center justify-between gap-4">
                <span className="text-slate-600 font-medium">Service</span>
                <span className="font-bold text-blue-950 text-right">
                  {bookingResult.serviceName}
                </span>
              </div>
              <div className="flex items-center justify-between gap-4">
                <span className="text-slate-600 font-medium">Date &amp; Time</span>
                <span className="font-bold text-blue-950 text-right">
                  {formatLocalDateTime(bookingResult.startsAt, bookingResult.timezone)}
                </span>
              </div>
              {bookingResult.holdExpiresAt && (
                <div className="flex items-center justify-between gap-4 pt-3 border-t border-slate-200">
                  <span className="text-slate-600 font-medium">Hold Deadline</span>
                  <span className="font-bold text-amber-800 text-right">
                    {formatLocalDateTime(
                      bookingResult.holdExpiresAt,
                      bookingResult.timezone
                    )}
                  </span>
                </div>
              )}
            </div>

            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                href="/booking/manage"
                className="inline-flex h-11 items-center rounded-full bg-[#38BDF8] px-7 text-sm font-extrabold text-[#041434] hover:bg-[#7DD3FC] transition-colors"
              >
                Manage or Reschedule Visit
              </Link>
              {bookingResult.icsDownloadUrl && (
                <a
                  href={bookingResult.icsDownloadUrl}
                  className="inline-flex h-11 items-center rounded-full border-2 border-[#041434] bg-white px-6 text-sm font-bold text-[#041434] hover:bg-[#041434] hover:text-white transition-colors"
                >
                  Download .ics Invite
                </a>
              )}
              {bookingResult.googleCalendarUrl && (
                <a
                  href={bookingResult.googleCalendarUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-11 items-center rounded-full border border-slate-300 bg-white px-6 text-sm font-bold text-blue-950 hover:bg-slate-50 transition-colors"
                >
                  Add to Google Calendar
                </a>
              )}
              <Link
                href="/"
                className="inline-flex h-11 items-center rounded-full border border-slate-300 bg-white px-7 text-sm font-bold text-blue-950 hover:bg-slate-50 transition-colors"
              >
                Return Home
              </Link>
            </div>
          </div>
        )}
      </div>

      {/* Visit Summary Rail */}
      <aside className="lg:col-span-3 lg:sticky lg:top-24 space-y-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
          <div className="border-b border-slate-100 pb-4">
            <h3 className="font-display font-bold uppercase text-xl text-[#041434]">
              Appointment Summary
            </h3>
          </div>

          <dl className="space-y-4 text-sm">
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Service
              </dt>
              <dd className="font-bold text-blue-950 mt-1">
                {selectedService ? selectedService.name : "Not selected yet"}
              </dd>
              {selectedService && (
                <dd className="text-xs text-slate-600 mt-0.5">
                  {selectedService.durationMinutes} min
                </dd>
              )}
            </div>

            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Clinician
              </dt>
              <dd className="font-semibold text-blue-950 mt-1">
                {selectedProvider
                  ? `${cleanProviderLabel(selectedProvider.displayName)}${
                      selectedProvider.credentials
                        ? `, ${selectedProvider.credentials}`
                        : ""
                    }`
                  : "First available provider"}
              </dd>
            </div>

            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Date &amp; Time
              </dt>
              <dd className="font-semibold text-blue-950 mt-1">
                {selectedSlot
                  ? formatLocalDateTime(selectedSlot.startsAt, timezone)
                  : selectedDate
                    ? `${formatDateTabParts(selectedDate).full} (pick time)`
                    : "Choose in Step 2"}
              </dd>
            </div>
          </dl>

          <div className="rounded-2xl bg-slate-50 border border-slate-200/70 p-4 space-y-1.5 text-xs text-slate-600">
            <p className="font-bold text-blue-950">Culver City Family Dental</p>
            <p>5859 Uplander Way, Culver City, CA 90230</p>
            <p>
              Phone:{" "}
              <a
                href="tel:+13106425999"
                className="font-bold text-cyan-700 hover:underline"
              >
                (310) 642-5999
              </a>
            </p>
          </div>
        </div>
      </aside>
    </div>
  );
}
