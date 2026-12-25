"use client";

import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, type UIMessage } from "ai";
import { CalendarCheck2, MessageCircle, PhoneCall, Send, Sparkles, X } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";

interface ProposedSlot {
  proposalToken: string;
  serviceKey: string;
  serviceName: string;
  bookingMode: "auto_confirm" | "staff_review";
  durationMinutes: number;
  startsAt: string;
  endsAt: string;
  localDate: string;
  localTimeLabel: string;
  timezone: string;
}

interface ConfirmedMiniBooking {
  referenceCode: string;
  status: string;
  icsDownloadUrl?: string;
  googleCalendarUrl?: string;
}

const STARTERS: Record<"en" | "es" | "pt", string[]> = {
  en: [
    "Book a cleaning or cosmetic consult",
    "What are your office hours and languages?",
    "Do you accept CareCredit or Cherry financing?",
  ],
  es: [
    "Quiero reservar una limpieza o consulta",
    "¿Cuáles son sus horarios y dirección?",
    "¿Aceptan seguro PPO o financiamiento?",
  ],
  pt: [
    "Quero agendar uma limpeza ou consulta",
    "Quais são os horários e o endereço?",
    "Vocês aceitam plano PPO ou financiamento?",
  ],
};

function InlineBookingCard({
  proposal,
  locale,
}: {
  proposal: ProposedSlot;
  locale: "en" | "es" | "pt";
}) {
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState<ConfirmedMiniBooking | null>(null);

  async function handleConfirm(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/booking/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          serviceKey: proposal.serviceKey,
          startsAt: proposal.startsAt,
          source: "chat",
          patient: {
            firstName,
            lastName,
            email,
            phone,
            preferredLanguage: locale,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setErr(data.message ?? "Unable to confirm slot.");
        return;
      }
      setConfirmed({
        referenceCode: data.booking.referenceCode,
        status: data.booking.status,
        icsDownloadUrl: data.booking.icsDownloadUrl,
        googleCalendarUrl: data.booking.googleCalendarUrl,
      });
    } finally {
      setSubmitting(false);
    }
  }

  if (confirmed) {
    return (
      <div className="mt-2 rounded-2xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs text-emerald-950 space-y-2">
        <p className="font-bold flex items-center gap-1.5">
          <CalendarCheck2 className="h-4 w-4 text-emerald-700" />
          {confirmed.status === "confirmed" ? "Appointment Confirmed" : "Hold Request Received"}
        </p>
        <p>
          Reference: <strong className="font-mono">{confirmed.referenceCode}</strong>
        </p>
        <div className="flex flex-wrap gap-2 pt-1">
          {confirmed.icsDownloadUrl && (
            <a
              href={confirmed.icsDownloadUrl}
              className="rounded-lg bg-white border border-emerald-300 px-2.5 py-1 font-semibold text-emerald-900 hover:bg-emerald-100"
            >
              Download .ics
            </a>
          )}
          {confirmed.googleCalendarUrl && (
            <a
              href={confirmed.googleCalendarUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-lg bg-white border border-emerald-300 px-2.5 py-1 font-semibold text-emerald-900 hover:bg-emerald-100"
            >
              Add to Google Calendar
            </a>
          )}
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleConfirm}
      className="mt-2 rounded-2xl border border-cyan-200 bg-white p-3.5 text-xs space-y-2.5 shadow-2xs"
    >
      <div className="border-b border-slate-100 pb-2">
        <p className="font-bold text-blue-950">{proposal.serviceName}</p>
        <p className="text-slate-600">
          {proposal.localDate} &middot; {proposal.localTimeLabel} (PT) &middot;{" "}
          {proposal.bookingMode === "auto_confirm" ? "Instant Confirm" : "Staff Hold Review"}
        </p>
      </div>
      {err && <p className="text-rose-700 font-semibold">{err}</p>}
      <div className="grid grid-cols-2 gap-2">
        <input
          type="text"
          required
          placeholder="First name"
          value={firstName}
          onChange={(e) => setFirstName(e.target.value)}
          className="h-8 rounded-lg border border-slate-200 px-2.5 text-xs"
        />
        <input
          type="text"
          required
          placeholder="Last name"
          value={lastName}
          onChange={(e) => setLastName(e.target.value)}
          className="h-8 rounded-lg border border-slate-200 px-2.5 text-xs"
        />
      </div>
      <div className="grid grid-cols-2 gap-2">
        <input
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="h-8 rounded-lg border border-slate-200 px-2.5 text-xs"
        />
        <input
          type="tel"
          placeholder="Phone"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          className="h-8 rounded-lg border border-slate-200 px-2.5 text-xs"
        />
      </div>
      <button
        type="submit"
        disabled={submitting}
        className="w-full h-8 rounded-lg bg-cyan-600 text-white font-bold hover:bg-cyan-700 disabled:opacity-50 cursor-pointer"
      >
        {submitting
          ? "Booking..."
          : proposal.bookingMode === "auto_confirm"
            ? "Confirm Appointment"
            : "Request Hold"}
      </button>
    </form>
  );
}

export default function ClinicChatWidget() {
  const [open, setOpen] = useState(false);
  const [locale, setLocale] = useState<"en" | "es" | "pt">("en");
  const [inputText, setInputText] = useState("");
  const [showHandoffForm, setShowHandoffForm] = useState(false);
  const [handoffSent, setHandoffSent] = useState(false);
  const [handoffForm, setHandoffForm] = useState({
    name: "",
    email: "",
    phone: "",
    summary: "",
  });

  const [sessionToken] = useState(() => {
    if (typeof window !== "undefined" && window.crypto?.randomUUID) {
      return window.crypto.randomUUID();
    }
    return `sess-${Math.random().toString(36).slice(2, 12)}`;
  });

  const transport = useMemo(
    () =>
      new DefaultChatTransport({
        api: "/api/chat",
        body: { sessionToken, locale },
      }),
    [sessionToken, locale]
  );

  const { messages, sendMessage, status, error } = useChat<UIMessage>({
    transport,
  });

  const isStreaming = status === "submitted" || status === "streaming";

  async function submitPrompt(text: string) {
    const trimmed = text.trim();
    if (!trimmed || isStreaming) return;
    setInputText("");
    await sendMessage({ text: trimmed });
  }

  async function submitHandoff(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/chat/handoff", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sessionToken, ...handoffForm }),
    });
    if (res.ok) {
      setHandoffSent(true);
      setShowHandoffForm(false);
    }
  }

  return (
    <div className="fixed bottom-5 right-5 z-50">
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-2.5 rounded-full bg-blue-950 px-5 py-3.5 text-sm font-bold text-white shadow-xl shadow-blue-950/25 hover:bg-blue-900 transition cursor-pointer"
        >
          <MessageCircle className="h-5 w-5 text-cyan-400" />
          <span>Questions or Book? (EN / ES / PT)</span>
        </button>
      ) : (
        <div className="w-[360px] sm:w-[400px] max-w-[calc(100vw-2rem)] h-[540px] max-h-[82vh] rounded-3xl border border-slate-200 bg-white shadow-2xl flex flex-col overflow-hidden">
          {/* Header */}
          <div className="bg-blue-950 px-4 py-3.5 text-white flex items-center justify-between gap-2 shrink-0">
            <div className="min-w-0">
              <p className="text-sm font-bold flex items-center gap-1.5">
                <Sparkles className="h-4 w-4 text-cyan-400 shrink-0" />
                <span className="truncate">Dr. Ferrari Virtual Receptionist</span>
              </p>
              <p className="text-[11px] text-blue-200">
                Hello &middot; Hola &middot; Olá
              </p>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {(["en", "es", "pt"] as const).map((lang) => (
                <button
                  key={lang}
                  type="button"
                  onClick={() => setLocale(lang)}
                  className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold uppercase cursor-pointer ${
                    locale === lang
                      ? "bg-cyan-500 text-white"
                      : "bg-white/10 text-blue-100 hover:bg-white/20"
                  }`}
                >
                  {lang}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close chat"
                className="ml-1 rounded-lg p-1 text-blue-200 hover:bg-white/10 hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50/70">
            {messages.length === 0 && (
              <div className="space-y-3">
                <div className="rounded-2xl bg-white border border-slate-200/80 p-3.5 text-xs text-slate-700 leading-relaxed shadow-2xs">
                  <p className="font-bold text-blue-950 mb-1">
                    Welcome to Culver City Family Dental Center
                  </p>
                  <p>
                    I can answer clinic policy, financing, and service questions or help you find and book an appointment with Dr. Cristiana Ferrari in English, Spanish, or Portuguese.
                  </p>
                </div>
                <div className="flex flex-col gap-1.5">
                  {STARTERS[locale].map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => submitPrompt(q)}
                      className="text-left rounded-xl border border-cyan-200 bg-cyan-50/60 px-3 py-2 text-xs font-semibold text-blue-950 hover:bg-cyan-100/70 transition cursor-pointer"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((msg) => {
              const isUser = msg.role === "user";
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isUser ? "items-end" : "items-start"}`}
                >
                  <div
                    className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                      isUser
                        ? "bg-blue-950 text-white"
                        : "bg-white border border-slate-200 text-slate-800 shadow-2xs"
                    }`}
                  >
                    {msg.parts.map((part, idx) => {
                      if (part.type === "text") {
                        return (
                          <p key={idx} className="whitespace-pre-wrap">
                            {part.text}
                          </p>
                        );
                      }

                      if (
                        part.type === "tool-propose_booking_slot" &&
                        part.state === "output-available"
                      ) {
                        const out = part.output as {
                          ok?: boolean;
                          proposal?: ProposedSlot;
                        };
                        if (out?.ok && out.proposal) {
                          return (
                            <InlineBookingCard
                              key={idx}
                              proposal={out.proposal}
                              locale={locale}
                            />
                          );
                        }
                      }

                      if (
                        part.type === "tool-search_clinic_knowledge" &&
                        part.state === "output-available"
                      ) {
                        const out = part.output as {
                          matches?: Array<{ title: string; sourceUrl: string }>;
                        };
                        if (out?.matches && out.matches.length > 0) {
                          const unique = Array.from(
                            new Map(
                              out.matches.map((m) => [m.sourceUrl, m])
                            ).values()
                          );
                          return (
                            <div key={idx} className="mt-2 flex flex-wrap gap-1.5">
                              {unique.map((m) => (
                                <Link
                                  key={m.sourceUrl}
                                  href={m.sourceUrl}
                                  className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-cyan-800 hover:bg-cyan-50"
                                >
                                  Source: {m.title}
                                </Link>
                              ))}
                            </div>
                          );
                        }
                      }

                      return null;
                    })}
                  </div>
                </div>
              );
            })}

            {error && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                Assistant is unavailable right now. Please{" "}
                <Link href="/book" className="font-bold underline">
                  book directly
                </Link>{" "}
                or call (310) 642-5999.
              </div>
            )}

            {handoffSent && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-medium text-emerald-900">
                Front-desk handoff sent. Our Culver City team will follow up shortly.
              </div>
            )}

            {showHandoffForm && (
              <form
                onSubmit={submitHandoff}
                className="rounded-2xl border border-slate-200 bg-white p-3.5 text-xs space-y-2 shadow-xs"
              >
                <p className="font-bold text-blue-950">Send to Front Desk</p>
                <input
                  type="text"
                  required
                  placeholder="Your name"
                  value={handoffForm.name}
                  onChange={(e) =>
                    setHandoffForm({ ...handoffForm, name: e.target.value })
                  }
                  className="h-8 w-full rounded-lg border border-slate-200 px-2.5"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="tel"
                    placeholder="Phone"
                    value={handoffForm.phone}
                    onChange={(e) =>
                      setHandoffForm({ ...handoffForm, phone: e.target.value })
                    }
                    className="h-8 rounded-lg border border-slate-200 px-2.5"
                  />
                  <input
                    type="email"
                    placeholder="Email"
                    value={handoffForm.email}
                    onChange={(e) =>
                      setHandoffForm({ ...handoffForm, email: e.target.value })
                    }
                    className="h-8 rounded-lg border border-slate-200 px-2.5"
                  />
                </div>
                <textarea
                  rows={2}
                  required
                  placeholder="How can our team help?"
                  value={handoffForm.summary}
                  onChange={(e) =>
                    setHandoffForm({ ...handoffForm, summary: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-200 p-2"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowHandoffForm(false)}
                    className="h-7 px-2.5 text-slate-600 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="h-7 rounded-lg bg-blue-950 px-3 font-bold text-white cursor-pointer"
                  >
                    Request Staff Follow-Up
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* Footer Input */}
          <div className="border-t border-slate-200 bg-white p-3 space-y-2 shrink-0">
            <div className="flex items-center justify-between text-[11px] text-slate-500 px-1">
              <span>Administrative support only</span>
              <button
                type="button"
                onClick={() => setShowHandoffForm((v) => !v)}
                className="inline-flex items-center gap-1 font-semibold text-cyan-700 hover:underline cursor-pointer"
              >
                <PhoneCall className="h-3 w-3" />
                <span>Talk to Front Desk</span>
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void submitPrompt(inputText);
              }}
              className="flex items-center gap-2"
            >
              <input
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder="Ask a question or request a slot..."
                className="h-10 flex-1 rounded-xl border border-slate-200 px-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-cyan-600 focus:outline-none"
              />
              <button
                type="submit"
                disabled={isStreaming || !inputText.trim()}
                aria-label="Send message"
                className="h-10 w-10 rounded-xl bg-cyan-500 text-white flex items-center justify-center hover:bg-cyan-600 disabled:opacity-50 cursor-pointer"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
