"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Search } from "lucide-react";
import { getPatientInitials } from "./StaffBadges";
import { TableSkeleton } from "./StaffSkeletons";

interface PatientRow {
  id: string;
  first_name: string;
  last_name: string;
  preferred_language: string;
  email: string | null;
  phone: string | null;
  preferences: {
    preferred_channel: string;
    email_opt_in: boolean;
  } | null;
  appointmentCount: number;
}

export default function StaffPatientsClient({
  patients,
  initialQuery,
}: {
  patients: PatientRow[];
  initialQuery: string;
}) {
  const router = useRouter();
  const [query, setQuery] = useState(initialQuery);
  const [isPending, startTransition] = useTransition();

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    startTransition(() => {
      const trimmed = query.trim();
      router.push(
        trimmed
          ? `/staff/patients?q=${encodeURIComponent(trimmed)}`
          : "/staff/patients"
      );
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Patients
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Clinic-scoped patient directory, contact details, and communication preferences.
          </p>
        </div>

        <form onSubmit={handleSearch} className="flex items-center gap-2.5">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search patient name..."
              className="h-10 w-64 rounded-xl border border-slate-200 bg-white pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 shadow-2xs transition focus:border-[#135D47] focus:outline-none focus:ring-2 focus:ring-[#135D47]/15"
            />
          </div>
          <button
            type="submit"
            disabled={isPending}
            className="h-10 rounded-xl bg-[#0F4C3A] px-4 text-sm font-semibold text-white shadow-xs transition hover:bg-[#135D47] disabled:opacity-50 cursor-pointer"
          >
            Search
          </button>
        </form>
      </div>

      {isPending ? (
        <TableSkeleton rows={5} cols={6} />
      ) : (
        <div className="rounded-2xl border border-slate-200/80 bg-white shadow-2xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full text-left divide-y divide-slate-200">
              <thead className="bg-slate-50/90 text-xs font-semibold uppercase tracking-wider text-slate-600">
                <tr>
                  <th className="px-6 py-3.5">Patient</th>
                  <th className="px-6 py-3.5">Phone</th>
                  <th className="px-6 py-3.5">Email</th>
                  <th className="px-6 py-3.5">Locale</th>
                  <th className="px-6 py-3.5">Preferences</th>
                  <th className="px-6 py-3.5 text-right">Visits</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {patients.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-6 py-12 text-center text-sm font-medium text-slate-600"
                    >
                      No patients match the search filter.
                    </td>
                  </tr>
                ) : (
                  patients.map((p) => {
                    const fullName = `${p.first_name} ${p.last_name}`.trim();
                    return (
                      <tr
                        key={p.id}
                        className="hover:bg-slate-50/80 transition-colors"
                      >
                        <td className="px-6 py-4">
                          <Link
                            href={`/staff/appointments?q=${encodeURIComponent(fullName)}`}
                            className="flex items-center gap-3 group"
                          >
                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-xs font-bold text-[#0F4C3A]">
                              {getPatientInitials(fullName)}
                            </span>
                            <span className="font-semibold text-slate-900 group-hover:text-[#0F4C3A] group-hover:underline">
                              {fullName}
                            </span>
                          </Link>
                        </td>
                        <td className="px-6 py-4 text-slate-700 font-medium tabular-nums">
                          {p.phone ?? "—"}
                        </td>
                        <td className="px-6 py-4 text-slate-700">
                          {p.email ?? "—"}
                        </td>
                        <td className="px-6 py-4">
                          <span className="rounded-md bg-slate-100 border border-slate-200 px-2 py-0.5 text-xs font-semibold uppercase text-slate-700">
                            {p.preferred_language}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-slate-700 font-medium">
                          {p.preferences
                            ? `${p.preferences.preferred_channel} · ${
                                p.preferences.email_opt_in
                                  ? "Email Opt-In"
                                  : "Email Off"
                              }`
                            : "Default"}
                        </td>
                        <td className="px-6 py-4 text-right font-bold text-slate-900 tabular-nums">
                          {p.appointmentCount}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
          <div className="border-t border-slate-200 bg-slate-50/70 px-6 py-3 text-xs font-medium text-slate-600">
            Showing <strong className="text-slate-900">{patients.length}</strong>{" "}
            patient record{patients.length === 1 ? "" : "s"}
          </div>
        </div>
      )}
    </div>
  );
}
