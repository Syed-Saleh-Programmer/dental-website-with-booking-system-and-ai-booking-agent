"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { formatClinicDateTime } from "./StaffBadges";
import { SkeletonBlock } from "./StaffSkeletons";

interface SupportCaseRow {
  id: string;
  case_type: string;
  urgency: string;
  status: string;
  escalation_rule?: string | null;
  contact_name: string;
  contact_email: string;
  contact_phone: string;
  summary: string;
  resolution_notes: string;
  created_at: string;
}

interface ConversationRow {
  id: string;
  locale: string;
  operating_mode: string;
  status: string;
  updated_at: string;
  messages: Array<{
    id: string;
    sender_role: string;
    content: string;
    created_at: string;
  }>;
}

interface WaitlistRow {
  id: string;
  status: string;
  preferred_time_window: string;
  notes: string;
  created_at: string;
  patients?: { first_name?: string; last_name?: string } | null;
  services?: { name?: string } | null;
}

interface FailedNotifRow {
  id: string;
  template_key: string;
  recipient_email: string | null;
  recipient_phone?: string | null;
  channel?: string;
  last_error: string | null;
  attempts: number;
  created_at: string;
}

const INPUT_CLS =
  "h-10 rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 shadow-2xs transition focus:border-[#135D47] focus:outline-none focus:ring-2 focus:ring-[#135D47]/15";

export default function StaffInboxClient({
  cases,
  waitlist,
  failedNotifications,
  conversations = [],
  timezone,
  canDrainOutbox,
}: {
  cases: SupportCaseRow[];
  waitlist: WaitlistRow[];
  failedNotifications: FailedNotifRow[];
  conversations?: ConversationRow[];
  timezone: string;
  canDrainOutbox: boolean;
}) {
  const router = useRouter();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [draining, setDraining] = useState(false);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [replyText, setReplyText] = useState<Record<string, string>>({});
  const [outboxMsg, setOutboxMsg] = useState<string | null>(null);

  async function updateCase(
    id: string,
    status: "assigned" | "resolved",
    assignToSelf: boolean
  ) {
    setBusyId(id);
    try {
      await fetch("/api/staff/inbox", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "support_case",
          id,
          status,
          assignToSelf,
          resolutionNotes: notes[id],
        }),
      });
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  async function updateWaitlist(
    id: string,
    status: "offered" | "booked" | "cancelled"
  ) {
    setBusyId(id);
    try {
      await fetch("/api/staff/inbox", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "waitlist",
          id,
          status,
        }),
      });
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  async function updateConversation(
    id: string,
    action: "take_over" | "resume_ai" | "close" | "reply"
  ) {
    setBusyId(id);
    try {
      await fetch("/api/staff/inbox", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "conversation",
          id,
          action,
          message: action === "reply" ? replyText[id] : undefined,
        }),
      });
      if (action === "reply") {
        setReplyText((prev) => ({ ...prev, [id]: "" }));
      }
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  async function drainOutbox() {
    setDraining(true);
    setOutboxMsg(null);
    try {
      const res = await fetch("/api/jobs/notifications", { method: "POST" });
      const data = await res.json();
      if (data.skipped) {
        setOutboxMsg(data.reason ?? "Resend is not configured.");
      } else if (data.ok) {
        setOutboxMsg(
          `Processed ${data.processed}: ${data.sent} sent, ${data.cancelled} cancelled, ${data.failed} failed.`
        );
        router.refresh();
      } else {
        setOutboxMsg(data.message ?? "Outbox run failed.");
      }
    } finally {
      setDraining(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Inbox &amp; Waitlist
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Patient callbacks, schedule reconciliations, priority waitlist, and email delivery retries.
          </p>
        </div>
        {canDrainOutbox && (
          <button
            type="button"
            disabled={draining}
            onClick={drainOutbox}
            className="inline-flex h-10 items-center rounded-xl bg-[#0F4C3A] px-4 text-sm font-semibold text-white shadow-xs transition hover:bg-[#135D47] disabled:opacity-50 cursor-pointer"
          >
            {draining ? "Running Outbox..." : "Drain Email Outbox"}
          </button>
        )}
      </div>

      {draining && <SkeletonBlock className="h-11 w-full rounded-xl" />}

      {outboxMsg && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-900">
          {outboxMsg}
        </div>
      )}

      {/* Support Cases */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900">
            Support Cases ({cases.length})
          </h2>
        </div>

        {cases.length === 0 ? (
          <div className="rounded-2xl border border-slate-200/80 bg-white p-10 text-center shadow-2xs">
            <p className="text-base font-bold text-slate-900">No open cases</p>
            <p className="text-sm text-slate-600 mt-1">
              Callback requests and schedule reconciliation tasks appear here.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {cases.map((c) => (
              <div
                key={c.id}
                className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 font-semibold uppercase text-slate-800">
                      {c.case_type}
                    </span>
                    {c.escalation_rule && (
                      <span className="rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 font-semibold text-indigo-800">
                        Rule: {c.escalation_rule}
                      </span>
                    )}
                    <span
                      className={`rounded-full border px-2.5 py-0.5 font-semibold uppercase ${
                        c.urgency === "urgent"
                          ? "border-rose-200 bg-rose-50 text-rose-800"
                          : "border-slate-200 bg-slate-50 text-slate-700"
                      }`}
                    >
                      {c.urgency}
                    </span>
                    <span className="font-bold uppercase text-[#0F4C3A]">
                      {c.status}
                    </span>
                    <span className="text-slate-500 tabular-nums font-medium">
                      {formatClinicDateTime(c.created_at, timezone)}
                    </span>
                  </div>
                  <p className="font-bold text-slate-900 text-base">
                    {c.summary}
                  </p>
                  <p className="text-sm text-slate-600">
                    {[c.contact_name, c.contact_phone, c.contact_email]
                      .filter(Boolean)
                      .join(" · ") || "Internal alert"}
                  </p>
                </div>

                {c.status !== "resolved" && c.status !== "closed" && (
                  <div className="flex flex-wrap items-center gap-2.5">
                    <input
                      value={notes[c.id] ?? c.resolution_notes ?? ""}
                      onChange={(e) =>
                        setNotes({ ...notes, [c.id]: e.target.value })
                      }
                      placeholder="Resolution note..."
                      className={INPUT_CLS}
                    />
                    <button
                      type="button"
                      disabled={busyId === c.id}
                      onClick={() => updateCase(c.id, "assigned", true)}
                      className="h-10 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
                    >
                      Assign
                    </button>
                    <button
                      type="button"
                      disabled={busyId === c.id}
                      onClick={() => updateCase(c.id, "resolved", true)}
                      className="h-10 rounded-xl bg-[#0F4C3A] px-4 text-sm font-semibold text-white hover:bg-[#135D47] disabled:opacity-50 cursor-pointer"
                    >
                      Resolve
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Waitlist */}
      <section className="space-y-3">
        <h2 className="text-base font-bold text-slate-900">
          Waitlist ({waitlist.length})
        </h2>
        {waitlist.length === 0 ? (
          <div className="rounded-2xl border border-slate-200/80 bg-white p-10 text-center shadow-2xs">
            <p className="text-base font-bold text-slate-900">
              No waitlist entries
            </p>
            <p className="text-sm text-slate-600 mt-1">
              Patients requesting earlier openings will be queued here.
            </p>
          </div>
        ) : (
          <div className="rounded-2xl border border-slate-200/80 bg-white shadow-2xs divide-y divide-slate-100">
            {waitlist.map((w) => (
              <div
                key={w.id}
                className="p-5 flex flex-wrap items-center justify-between gap-4 text-sm"
              >
                <div>
                  <p className="font-bold text-slate-900 text-base">
                    {w.patients?.first_name} {w.patients?.last_name}{" "}
                    <span className="text-slate-600 font-medium">
                      · {w.services?.name ?? "Service"}
                    </span>
                  </p>
                  <p className="text-xs font-medium text-slate-600 mt-1">
                    Window: {w.preferred_time_window} ·{" "}
                    <span className="uppercase font-bold text-[#0F4C3A]">
                      {w.status}
                    </span>
                  </p>
                </div>
                {w.status === "active" && (
                  <div className="flex gap-2.5">
                    <button
                      type="button"
                      disabled={busyId === w.id}
                      onClick={() => updateWaitlist(w.id, "offered")}
                      className="h-10 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      Mark Offered
                    </button>
                    <button
                      type="button"
                      disabled={busyId === w.id}
                      onClick={() => updateWaitlist(w.id, "booked")}
                      className="h-10 rounded-xl bg-[#0F4C3A] px-4 text-sm font-semibold text-white hover:bg-[#135D47] cursor-pointer"
                    >
                      Mark Booked
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* AI Chat Conversations & Human Takeover */}
      <section className="space-y-3">
        <h2 className="text-base font-bold text-slate-900">
          AI Receptionist Conversations &amp; Human Takeover ({conversations.length})
        </h2>
        {conversations.length === 0 ? (
          <div className="rounded-2xl border border-slate-200/80 bg-white p-8 text-center shadow-2xs">
            <p className="text-sm text-slate-600">
              Website AI chat transcripts and human takeovers appear here.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {conversations.map((conv) => {
              const isTakeover = conv.operating_mode === "human_takeover";
              return (
                <div
                  key={conv.id}
                  className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span
                        className={`rounded-full px-2.5 py-0.5 font-bold uppercase ${
                          isTakeover
                            ? "bg-amber-100 text-amber-900 border border-amber-300"
                            : "bg-emerald-50 text-emerald-800 border border-emerald-200"
                        }`}
                      >
                        {isTakeover ? "Human Takeover (AI Paused)" : conv.operating_mode}
                      </span>
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 font-semibold uppercase text-slate-700">
                        {conv.locale}
                      </span>
                      <span className="text-slate-500">
                        Updated {formatClinicDateTime(conv.updated_at, timezone)}
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {!isTakeover ? (
                        <button
                          type="button"
                          disabled={busyId === conv.id}
                          onClick={() => updateConversation(conv.id, "take_over")}
                          className="h-8 rounded-lg bg-amber-600 px-3 text-xs font-semibold text-white hover:bg-amber-700 cursor-pointer"
                        >
                          Take Over Chat
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={busyId === conv.id}
                          onClick={() => updateConversation(conv.id, "resume_ai")}
                          className="h-8 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
                        >
                          Resume AI
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="rounded-xl bg-slate-50 border border-slate-200/70 p-3 space-y-1.5 max-h-48 overflow-y-auto text-xs">
                    {conv.messages.map((m) => (
                      <div key={m.id}>
                        <span className="font-bold uppercase text-[10px] text-slate-500 mr-1.5">
                          [{m.sender_role}]
                        </span>
                        <span className="text-slate-800">{m.content}</span>
                      </div>
                    ))}
                  </div>

                  <div className="flex gap-2">
                    <input
                      value={replyText[conv.id] ?? ""}
                      onChange={(e) =>
                        setReplyText((prev) => ({ ...prev, [conv.id]: e.target.value }))
                      }
                      placeholder="Log a staff reply or note on this conversation..."
                      className={`${INPUT_CLS} flex-1`}
                    />
                    <button
                      type="button"
                      disabled={busyId === conv.id || !(replyText[conv.id] ?? "").trim()}
                      onClick={() => updateConversation(conv.id, "reply")}
                      className="h-10 rounded-xl bg-[#0F4C3A] px-4 text-xs font-semibold text-white hover:bg-[#135D47] disabled:opacity-50 cursor-pointer"
                    >
                      Save Staff Note
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Failed Notifications */}
      {failedNotifications.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-base font-bold text-rose-800">
            Failed Deliveries ({failedNotifications.length})
          </h2>
          <div className="rounded-2xl border border-rose-200 bg-rose-50/80 divide-y divide-rose-200 overflow-hidden">
            {failedNotifications.map((n) => (
              <div key={n.id} className="p-4 text-sm text-rose-900">
                <p className="font-bold">
                  {n.template_key} ({n.channel ?? "email"}) <ArrowRight className="inline h-3.5 w-3.5 align-text-bottom mx-0.5" /> {n.recipient_email || n.recipient_phone} ({n.attempts} attempts)
                </p>
                <p className="text-xs mt-1">{n.last_error || "Delivery failed"}</p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
