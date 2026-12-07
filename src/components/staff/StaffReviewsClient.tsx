"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { StaffAppointmentRow } from "@/lib/server/staff/portal-data";
import { formatClinicDateTime } from "./StaffBadges";

export default function StaffReviewsClient({
  items,
  timezone,
  renderedAtIso,
}: {
  items: StaffAppointmentRow[];
  timezone: string;
  renderedAtIso: string;
}) {
  const renderedAtMs = new Date(renderedAtIso).getTime();
  const router = useRouter();
  const [reasons, setReasons] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);

  async function decide(appointmentId: string, decision: "approve" | "decline") {
    setBusyId(appointmentId);
    setFeedback(null);
    try {
      const res = await fetch(`/api/staff/holds/${appointmentId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          decision,
          reason: reasons[appointmentId] ?? "",
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setFeedback({
          ok: false,
          text: data.message ?? "Unable to process decision.",
        });
        router.refresh();
        return;
      }
      setFeedback({
        ok: true,
        text: `${data.outcome.referenceCode} ${
          decision === "approve" ? "confirmed" : "declined"
        }.`,
      });
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Review Queue
        </h1>
        <p className="text-sm text-slate-600 mt-0.5">
          Specialized treatment requests and pending time-slot holds awaiting staff confirmation.
        </p>
      </div>

      {feedback && (
        <div
          className={`rounded-xl px-4 py-3 text-sm font-medium border ${
            feedback.ok
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-rose-50 border-rose-200 text-rose-800"
          }`}
        >
          {feedback.text}
        </div>
      )}

      {items.length === 0 ? (
        <div className="rounded-2xl border border-slate-200/80 bg-white p-12 text-center shadow-2xs">
          <p className="text-base font-bold text-slate-900">
            No pending review requests
          </p>
          <p className="text-sm text-slate-600 mt-1">
            Specialized consultations requiring staff confirmation will appear in this queue.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {items.map((item) => {
            const isExpired =
              item.hold?.status === "expired" ||
              item.follow_up_required ||
              (item.hold?.expires_at &&
                new Date(item.hold.expires_at).getTime() <= renderedAtMs);

            return (
              <div
                key={item.id}
                className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-2xs space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <Link
                        href={`/staff/appointments/${item.id}`}
                        className="rounded-lg bg-slate-100 px-2.5 py-1 font-[family-name:var(--font-portal-mono)] text-xs font-semibold text-[#0F4C3A] hover:underline"
                      >
                        {item.reference_code}
                      </Link>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                          isExpired
                            ? "border-rose-200 bg-rose-50 text-rose-800"
                            : "border-amber-200 bg-amber-50 text-amber-800"
                        }`}
                      >
                        {isExpired ? "Expired Hold" : "Active Hold"}
                      </span>
                    </div>

                    <p className="text-base font-bold text-slate-900 mt-2">
                      {item.patient
                        ? `${item.patient.first_name} ${item.patient.last_name}`
                        : "Patient"}{" "}
                      · {item.service?.name ?? "Consultation"}
                    </p>
                    <p className="text-sm text-slate-600 mt-0.5 tabular-nums">
                      Requested for {formatClinicDateTime(item.starts_at, timezone)} ·{" "}
                      {item.provider?.display_name ?? "Any Provider"}
                    </p>
                  </div>

                  <div className="text-xs font-medium text-slate-600 tabular-nums">
                    {item.hold?.expires_at
                      ? `Hold expires ${formatClinicDateTime(item.hold.expires_at, timezone)}`
                      : ""}
                  </div>
                </div>

                {item.patient_notes && (
                  <p className="rounded-xl bg-slate-50 border border-slate-200/80 px-4 py-2.5 text-sm text-slate-700">
                    <span className="font-semibold text-slate-900">Notes:</span>{" "}
                    {item.patient_notes}
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <input
                    value={reasons[item.id] ?? ""}
                    onChange={(e) =>
                      setReasons({ ...reasons, [item.id]: e.target.value })
                    }
                    placeholder="Decision note (optional)"
                    className="h-10 flex-1 min-w-[220px] rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 shadow-2xs focus:border-[#135D47] focus:outline-none focus:ring-2 focus:ring-[#135D47]/15"
                  />
                  <button
                    type="button"
                    disabled={busyId === item.id || Boolean(isExpired)}
                    onClick={() => decide(item.id, "approve")}
                    className="h-10 rounded-xl bg-[#0F4C3A] px-4 text-sm font-semibold text-white hover:bg-[#135D47] disabled:opacity-45 cursor-pointer"
                  >
                    Approve &amp; Confirm
                  </button>
                  <button
                    type="button"
                    disabled={busyId === item.id}
                    onClick={() => decide(item.id, "decline")}
                    className="h-10 rounded-xl border border-rose-300 bg-white px-4 text-sm font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-45 cursor-pointer"
                  >
                    Decline
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
