"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Plus, Search } from "lucide-react";
import type { StaffAppointmentRow } from "@/lib/server/staff/portal-data";
import {
  StatusBadge,
  formatClinicDateTime,
  getPatientInitials,
} from "./StaffBadges";
import { TableSkeleton } from "./StaffSkeletons";

interface CatalogItem {
  id: string;
  service_key?: string;
  name?: string;
  display_name?: string;
  code?: string;
}

const INPUT_CLS =
  "h-10 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 shadow-2xs transition focus:border-[#135D47] focus:outline-none focus:ring-2 focus:ring-[#135D47]/15";

const LABEL_CLS =
  "block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1.5";

export default function StaffAppointmentsClient({
  initialAppointments,
  services,
  providers,
  chairs,
  timezone,
  initialQuery = "",
  initialOpenCreate = false,
}: {
  initialAppointments: StaffAppointmentRow[];
  services: CatalogItem[];
  providers: CatalogItem[];
  chairs: CatalogItem[];
  timezone: string;
  initialQuery?: string;
  initialOpenCreate?: boolean;
}) {
  const router = useRouter();
  const [appointments, setAppointments] = useState(initialAppointments);
  const [q, setQ] = useState(initialQuery);
  const [status, setStatus] = useState("all");
  const [providerId, setProviderId] = useState("all");
  const [source, setSource] = useState("all");
  const [searching, setSearching] = useState(false);

  const [showCreate, setShowCreate] = useState(initialOpenCreate);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [form, setForm] = useState({
    serviceId: services[0]?.id ?? "",
    providerId: "",
    chairId: "",
    source: "staff_phone" as "staff_phone" | "walk_in",
    startsAtLocal: "",
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    preferredLanguage: "en" as "en" | "es" | "pt",
    patientNotes: "",
  });

  async function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    setSearching(true);
    try {
      const params = new URLSearchParams();
      if (q.trim()) params.set("q", q.trim());
      if (status !== "all") params.set("status", status);
      if (providerId !== "all") params.set("providerId", providerId);
      if (source !== "all") params.set("source", source);
      const res = await fetch(`/api/staff/appointments?${params.toString()}`);
      const data = await res.json();
      if (data.ok) {
        setAppointments(data.appointments);
      }
    } finally {
      setSearching(false);
    }
  }

  async function handleResetFilters() {
    setQ("");
    setStatus("all");
    setProviderId("all");
    setSource("all");
    setSearching(true);
    try {
      const res = await fetch("/api/staff/appointments");
      const data = await res.json();
      if (data.ok) {
        setAppointments(data.appointments);
      }
    } finally {
      setSearching(false);
    }
  }

  async function handleCreateBooking(e: React.FormEvent) {
    e.preventDefault();
    setCreateError(null);
    setCreating(true);
    try {
      const isoDate = new Date(form.startsAtLocal).toISOString();
      const res = await fetch("/api/staff/appointments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          serviceId: form.serviceId,
          providerId: form.providerId || null,
          chairId: form.chairId || null,
          source: form.source,
          startsAt: isoDate,
          bypassNotice: true,
          patientNotes: form.patientNotes,
          patient: {
            firstName: form.firstName,
            lastName: form.lastName,
            email: form.email,
            phone: form.phone,
            preferredLanguage: form.preferredLanguage,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setCreateError(data.message ?? "Unable to create booking.");
        return;
      }
      setShowCreate(false);
      router.push(`/staff/appointments/${data.booking.appointmentId}`);
      router.refresh();
    } catch {
      setCreateError("Invalid date/time or network error.");
    } finally {
      setCreating(false);
    }
  }

  const hasActiveFilter =
    q.trim() !== "" || status !== "all" || providerId !== "all" || source !== "all";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Appointments
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Search, filter, and create phone or walk-in clinic bookings.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowCreate((v) => !v)}
          className={`inline-flex h-10 items-center gap-2 rounded-xl px-4 text-sm font-semibold transition cursor-pointer ${
            showCreate
              ? "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              : "bg-[#0F4C3A] text-white shadow-xs hover:bg-[#135D47]"
          }`}
        >
          {showCreate ? (
            "Close Booking Form"
          ) : (
            <>
              <Plus className="h-4 w-4" />
              <span>New Booking</span>
            </>
          )}
        </button>
      </div>

      {showCreate && (
        <form
          onSubmit={handleCreateBooking}
          className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-2xs space-y-5"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-3.5">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Phone / Walk-In Booking
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                Direct desk scheduling bypasses online notice windows and confirms immediately.
              </p>
            </div>
          </div>

          {createError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800">
              {createError}
            </div>
          )}

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className={LABEL_CLS}>Service</label>
              <select
                value={form.serviceId}
                onChange={(e) => setForm({ ...form, serviceId: e.target.value })}
                className={INPUT_CLS}
              >
                {services.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={LABEL_CLS}>Start Time</label>
              <input
                type="datetime-local"
                required
                value={form.startsAtLocal}
                onChange={(e) =>
                  setForm({ ...form, startsAtLocal: e.target.value })
                }
                className={INPUT_CLS}
              />
            </div>
            <div>
              <label className={LABEL_CLS}>Provider</label>
              <select
                value={form.providerId}
                onChange={(e) => setForm({ ...form, providerId: e.target.value })}
                className={INPUT_CLS}
              >
                <option value="">Auto-assign</option>
                {providers.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.display_name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={LABEL_CLS}>Chair / Room</label>
              <select
                value={form.chairId}
                onChange={(e) => setForm({ ...form, chairId: e.target.value })}
                className={INPUT_CLS}
              >
                <option value="">Auto-assign</option>
                {chairs.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name ?? c.code}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={LABEL_CLS}>Source</label>
              <select
                value={form.source}
                onChange={(e) =>
                  setForm({
                    ...form,
                    source: e.target.value as "staff_phone" | "walk_in",
                  })
                }
                className={INPUT_CLS}
              >
                <option value="staff_phone">Phone Desk</option>
                <option value="walk_in">Walk-In</option>
              </select>
            </div>
            <div>
              <label className={LABEL_CLS}>First Name</label>
              <input
                required
                placeholder="Jane"
                value={form.firstName}
                onChange={(e) => setForm({ ...form, firstName: e.target.value })}
                className={INPUT_CLS}
              />
            </div>
            <div>
              <label className={LABEL_CLS}>Last Name</label>
              <input
                required
                placeholder="Doe"
                value={form.lastName}
                onChange={(e) => setForm({ ...form, lastName: e.target.value })}
                className={INPUT_CLS}
              />
            </div>
            <div>
              <label className={LABEL_CLS}>Language</label>
              <select
                value={form.preferredLanguage}
                onChange={(e) =>
                  setForm({
                    ...form,
                    preferredLanguage: e.target.value as "en" | "es" | "pt",
                  })
                }
                className={INPUT_CLS}
              >
                <option value="en">English</option>
                <option value="es">Spanish</option>
                <option value="pt">Portuguese</option>
              </select>
            </div>
            <div>
              <label className={LABEL_CLS}>Phone</label>
              <input
                placeholder="(310) 555-0199"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className={INPUT_CLS}
              />
            </div>
            <div>
              <label className={LABEL_CLS}>Email</label>
              <input
                type="email"
                placeholder="patient@example.com"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className={INPUT_CLS}
              />
            </div>
            <div className="sm:col-span-2">
              <label className={LABEL_CLS}>Patient Notes</label>
              <input
                placeholder="Reason for visit or scheduling notes"
                value={form.patientNotes}
                onChange={(e) =>
                  setForm({ ...form, patientNotes: e.target.value })
                }
                className={INPUT_CLS}
              />
            </div>
          </div>

          <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              className="inline-flex h-10 items-center rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={creating}
              className="inline-flex h-10 items-center rounded-xl bg-[#0F4C3A] px-5 text-sm font-semibold text-white shadow-xs hover:bg-[#135D47] disabled:opacity-50 cursor-pointer"
            >
              {creating ? "Creating..." : "Create Booking"}
            </button>
          </div>
        </form>
      )}

      {/* Enterprise Filter Toolbar */}
      <form
        onSubmit={handleSearch}
        className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs grid sm:grid-cols-2 lg:grid-cols-12 gap-3"
      >
        <div className="relative lg:col-span-4">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Reference code, patient, email, or phone..."
            className={`${INPUT_CLS} pl-10`}
          />
        </div>

        <div className="lg:col-span-2">
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className={INPUT_CLS}
          >
            <option value="all">All Statuses</option>
            <option value="requested">Requested</option>
            <option value="confirmed">Confirmed</option>
            <option value="arrived">Arrived</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
            <option value="declined">Declined</option>
            <option value="no_show">No Show</option>
          </select>
        </div>

        <div className="lg:col-span-2">
          <select
            value={providerId}
            onChange={(e) => setProviderId(e.target.value)}
            className={INPUT_CLS}
          >
            <option value="all">All Providers</option>
            {providers.map((p) => (
              <option key={p.id} value={p.id}>
                {p.display_name}
              </option>
            ))}
          </select>
        </div>

        <div className="lg:col-span-2">
          <select
            value={source}
            onChange={(e) => setSource(e.target.value)}
            className={INPUT_CLS}
          >
            <option value="all">All Channels</option>
            <option value="website">Website</option>
            <option value="staff_phone">Phone Desk</option>
            <option value="walk_in">Walk-In</option>
            <option value="chat">AI Chat</option>
          </select>
        </div>

        <div className="lg:col-span-2 flex gap-2">
          <button
            type="submit"
            disabled={searching}
            className="flex-1 h-10 rounded-xl bg-[#0F4C3A] px-4 text-sm font-semibold text-white shadow-2xs transition hover:bg-[#135D47] disabled:opacity-50 cursor-pointer"
          >
            Apply
          </button>
          {hasActiveFilter && (
            <button
              type="button"
              onClick={handleResetFilters}
              disabled={searching}
              className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Reset
            </button>
          )}
        </div>
      </form>

      {searching ? (
        <TableSkeleton rows={6} cols={7} />
      ) : (
        <div className="rounded-2xl border border-slate-200/80 bg-white shadow-2xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full text-left divide-y divide-slate-200">
              <thead className="bg-slate-50/90 text-xs font-semibold uppercase tracking-wider text-slate-600">
                <tr>
                  <th className="px-5 py-3.5">Reference</th>
                  <th className="px-5 py-3.5">Patient</th>
                  <th className="px-5 py-3.5">Service</th>
                  <th className="px-5 py-3.5">Schedule</th>
                  <th className="px-5 py-3.5">Provider / Chair</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5">Channel</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {appointments.length === 0 ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="px-6 py-12 text-center text-sm font-medium text-slate-600"
                    >
                      No appointments match the current filters.
                    </td>
                  </tr>
                ) : (
                  appointments.map((appt) => {
                    const fullName = appt.patient
                      ? `${appt.patient.first_name} ${appt.patient.last_name}`
                      : "Patient";
                    return (
                      <tr
                        key={appt.id}
                        className="hover:bg-slate-50/80 transition-colors"
                      >
                        <td className="px-5 py-4 whitespace-nowrap">
                          <Link
                            href={`/staff/appointments/${appt.id}`}
                            className="inline-flex items-center rounded-lg bg-slate-100 px-2.5 py-1 font-[family-name:var(--font-portal-mono)] text-xs font-semibold text-[#0F4C3A] hover:bg-emerald-50 hover:underline"
                          >
                            {appt.reference_code}
                          </Link>
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3 min-w-[200px]">
                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-xs font-bold text-[#0F4C3A]">
                              {getPatientInitials(fullName)}
                            </span>
                            <div className="min-w-0">
                              <p className="font-semibold text-slate-900 truncate">
                                {fullName}
                              </p>
                              <p className="text-xs text-slate-600 truncate">
                                {appt.patient?.phone || appt.patient?.email || "—"}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-5 py-4 font-medium text-slate-800">
                          {appt.service?.name ?? "—"}
                        </td>
                        <td className="px-5 py-4 whitespace-nowrap text-slate-700 font-medium tabular-nums">
                          {formatClinicDateTime(appt.starts_at, timezone)}
                        </td>
                        <td className="px-5 py-4">
                          <p className="font-medium text-slate-900">
                            {appt.provider?.display_name ?? "—"}
                          </p>
                          <p className="text-xs text-slate-600">
                            {appt.chair?.name ?? appt.chair?.code ?? "—"}
                          </p>
                        </td>
                        <td className="px-5 py-4 whitespace-nowrap">
                          <StatusBadge status={appt.status} />
                        </td>
                        <td className="px-5 py-4 whitespace-nowrap capitalize font-medium text-slate-700">
                          {appt.source.replace("_", " ")}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
          <div className="border-t border-slate-200 bg-slate-50/70 px-5 py-3 text-xs font-medium text-slate-600 flex items-center justify-between">
            <span>
              Showing <strong className="text-slate-900">{appointments.length}</strong>{" "}
              appointment{appointments.length === 1 ? "" : "s"}
            </span>
            <span>Times in {timezone}</span>
          </div>
        </div>
      )}
    </div>
  );
}
