"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { StaffRole } from "@/lib/server/staff/auth";
import { formatClinicDateTime } from "./StaffBadges";
import { SkeletonBlock } from "./StaffSkeletons";

interface ServiceItem {
  id: string;
  name: string;
  booking_mode: "auto_confirm" | "staff_review";
  duration_minutes: number;
  buffer_minutes: number;
  min_notice_minutes: number;
  is_active: boolean;
}

const INPUT_CLS =
  "h-10 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 shadow-2xs transition focus:border-[#135D47] focus:outline-none focus:ring-2 focus:ring-[#135D47]/15 disabled:bg-slate-100 disabled:text-slate-500";

const LABEL_CLS =
  "block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1.5";

export default function StaffSettingsClient({
  role,
  aal,
  currentUserId,
  timezone,
  clinic,
  services,
  providers,
  exceptions,
  memberships,
  invitations,
  auditEvents,
  integrations = [],
}: {
  role: StaffRole;
  aal: "aal1" | "aal2";
  currentUserId: string;
  timezone: string;
  clinic: {
    online_booking_enabled: boolean;
    ai_support_enabled: boolean;
    review_hold_hours: number;
    review_cutoff_minutes: number;
    calendar_provider?: "google" | "none";
    email_provider?: "gmail" | "resend";
    front_desk_alert_email?: string | null;
    front_desk_alert_phone?: string | null;
    sms_alerts_enabled?: boolean;
    sms_reminders_enabled?: boolean;
  } | null;
  services: ServiceItem[];
  providers: Array<{ id: string; display_name: string }>;
  exceptions: Array<{
    id: string;
    kind: string;
    starts_at: string;
    ends_at: string;
    reason: string;
  }>;
  memberships: Array<{
    id: string;
    user_id: string;
    role: string;
    status: string;
    created_at: string;
  }>;
  invitations: Array<{
    id: string;
    email: string;
    role: string;
    status: string;
    expires_at: string;
  }>;
  auditEvents: Array<{
    id: string;
    actor_role: string | null;
    action: string;
    entity_type: string;
    created_at: string;
  }>;
  integrations?: Array<{
    id: string;
    category: string;
    vendor: string;
    account_email: string;
    external_resource_name: string;
    sync_direction: string;
    last_synced_at: string | null;
    last_error: string | null;
    is_active: boolean;
  }>;
}) {
  const router = useRouter();
  const canEditSettings = role === "admin" || role === "manager";
  const isAdmin = role === "admin";
  const hasMfa = aal === "aal2";

  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const [onlineBookingEnabled, setOnlineBookingEnabled] = useState(
    clinic?.online_booking_enabled ?? true
  );
  const [aiSupportEnabled, setAiSupportEnabled] = useState(
    clinic?.ai_support_enabled ?? true
  );
  const [reviewHoldHours, setReviewHoldHours] = useState(
    clinic?.review_hold_hours ?? 24
  );
  const [reviewCutoffMinutes, setReviewCutoffMinutes] = useState(
    clinic?.review_cutoff_minutes ?? 120
  );
  const [calendarProvider, setCalendarProvider] = useState<"google" | "none">(
    clinic?.calendar_provider ?? "google"
  );
  const [emailProvider, setEmailProvider] = useState<"gmail" | "resend">(
    clinic?.email_provider ?? "resend"
  );
  const [frontDeskAlertEmail, setFrontDeskAlertEmail] = useState(
    clinic?.front_desk_alert_email ?? ""
  );
  const [frontDeskAlertPhone, setFrontDeskAlertPhone] = useState(
    clinic?.front_desk_alert_phone ?? ""
  );
  const [smsAlertsEnabled, setSmsAlertsEnabled] = useState(
    clinic?.sms_alerts_enabled ?? false
  );
  const [smsRemindersEnabled, setSmsRemindersEnabled] = useState(
    clinic?.sms_reminders_enabled ?? false
  );
  const [icsFeedUrl, setIcsFeedUrl] = useState<string | null>(null);

  const [excKind, setExcKind] = useState<"closure" | "block" | "extended_hours">(
    "closure"
  );
  const [excStart, setExcStart] = useState("");
  const [excEnd, setExcEnd] = useState("");
  const [excProviderId, setExcProviderId] = useState("");
  const [excReason, setExcReason] = useState("");

  const [enrollData, setEnrollData] = useState<{
    factorId: string;
    qrCode: string;
    secret: string;
  } | null>(null);
  const [totpCode, setTotpCode] = useState("");

  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<"staff" | "manager">("staff");
  const [createdInviteLink, setCreatedInviteLink] = useState<string | null>(null);

  async function saveClinicSettings(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    setErr(null);
    setBusy(true);
    try {
      const res = await fetch("/api/staff/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "clinic",
          onlineBookingEnabled,
          aiSupportEnabled,
          reviewHoldHours: Number(reviewHoldHours),
          reviewCutoffMinutes: Number(reviewCutoffMinutes),
          calendarProvider,
          emailProvider,
          frontDeskAlertEmail,
          frontDeskAlertPhone,
          smsAlertsEnabled,
          smsRemindersEnabled,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setErr(data.message ?? "Unable to update clinic settings.");
        return;
      }
      setMsg("Clinic settings saved.");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function saveService(svc: ServiceItem) {
    setMsg(null);
    setErr(null);
    setBusy(true);
    try {
      const res = await fetch("/api/staff/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "service",
          serviceId: svc.id,
          bookingMode: svc.booking_mode,
          durationMinutes: svc.duration_minutes,
          bufferMinutes: svc.buffer_minutes,
          minNoticeMinutes: svc.min_notice_minutes,
          isActive: svc.is_active,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setErr(data.message ?? "Unable to update service.");
        return;
      }
      setMsg(`Updated ${svc.name}.`);
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function addException(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    setErr(null);
    setBusy(true);
    try {
      const res = await fetch("/api/staff/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "exception",
          kind: excKind,
          startsAt: new Date(excStart).toISOString(),
          endsAt: new Date(excEnd).toISOString(),
          providerId: excProviderId || null,
          reason: excReason,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setErr(data.message ?? "Unable to create schedule exception.");
        return;
      }
      const affectedCount =
        (data.result?.affected_appointment_ids as unknown[] | undefined)?.length ?? 0;
      setMsg(
        affectedCount > 0
          ? `Exception saved. Flagged ${affectedCount} overlapping visit(s) for reconciliation.`
          : "Schedule exception saved."
      );
      setExcStart("");
      setExcEnd("");
      setExcReason("");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function startMfaEnroll() {
    setErr(null);
    setBusy(true);
    try {
      const res = await fetch("/api/staff/auth/mfa", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "enroll" }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setErr(data.message ?? "Unable to start MFA enrollment.");
        return;
      }
      setEnrollData({
        factorId: data.factorId,
        qrCode: data.qrCode,
        secret: data.secret,
      });
    } finally {
      setBusy(false);
    }
  }

  async function verifyMfaEnroll(e: React.FormEvent) {
    e.preventDefault();
    if (!enrollData) return;
    setErr(null);
    setBusy(true);
    try {
      const res = await fetch("/api/staff/auth/mfa", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "verify",
          factorId: enrollData.factorId,
          code: totpCode,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setErr(data.message ?? "MFA verification failed.");
        return;
      }
      setEnrollData(null);
      setTotpCode("");
      setMsg("MFA verified (aal2).");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function sendInvite(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    setErr(null);
    setCreatedInviteLink(null);
    setBusy(true);
    try {
      const res = await fetch("/api/staff/invitations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "create",
          email: inviteEmail,
          role: inviteRole,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setErr(data.message ?? "Unable to send invitation.");
        return;
      }
      setInviteEmail("");
      setCreatedInviteLink(data.invitation?.invitePath ?? null);
      setMsg(`Invitation created for ${data.invitation?.email}.`);
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function manageInvite(action: "resend" | "revoke", invitationId: string) {
    setMsg(null);
    setErr(null);
    setBusy(true);
    try {
      const res = await fetch("/api/staff/invitations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, invitationId }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setErr(data.message ?? "Unable to update invitation.");
        return;
      }
      if (data.invitation?.invitePath) {
        setCreatedInviteLink(data.invitation.invitePath);
      }
      setMsg(`Invitation ${action === "resend" ? "resent" : "revoked"}.`);
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function revokeMember(userId: string) {
    setMsg(null);
    setErr(null);
    setBusy(true);
    try {
      const res = await fetch(`/api/staff/memberships/${userId}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setErr(data.message ?? "Unable to revoke membership.");
        return;
      }
      setMsg("Membership revoked.");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function rotateIcsFeed() {
    setMsg(null);
    setErr(null);
    setBusy(true);
    try {
      const res = await fetch("/api/staff/integrations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "rotate_ics_feed" }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setErr(data.message ?? "Unable to generate .ics feed.");
        return;
      }
      const origin = typeof window !== "undefined" ? window.location.origin : "";
      setIcsFeedUrl(`${origin}/api/calendar/feed.ics?token=${encodeURIComponent(data.feedToken)}`);
      setMsg("Private .ics calendar feed URL generated (save it now; previous links are revoked).");
    } finally {
      setBusy(false);
    }
  }

  async function disconnectIntegration(connectionId: string) {
    setMsg(null);
    setErr(null);
    setBusy(true);
    try {
      const res = await fetch("/api/staff/integrations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "disconnect", connectionId }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setErr(data.message ?? "Unable to disconnect integration.");
        return;
      }
      setMsg("Integration disconnected.");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Settings &amp; Team
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Active Role:{" "}
            <span className="uppercase font-bold text-slate-900">{role}</span> ·
            Assurance Level:{" "}
            <span className="uppercase font-bold text-[#0F4C3A]">{aal}</span>
          </p>
        </div>
        {busy && <SkeletonBlock className="h-6 w-28" />}
      </div>

      {err && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800">
          {err}
        </div>
      )}
      {msg && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
          {msg}
        </div>
      )}

      {/* Automation Switches & Deadlines */}
      <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-2xs space-y-5">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            Automation &amp; Hold Deadlines
          </h2>
          <p className="text-xs text-slate-600 mt-0.5">
            Control online self-scheduling availability and staff review expiration thresholds.
          </p>
        </div>

        <form
          onSubmit={saveClinicSettings}
          className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end"
        >
          <label className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50/70 px-4 h-10 text-sm font-semibold text-slate-800 cursor-pointer">
            <input
              type="checkbox"
              disabled={!canEditSettings}
              checked={onlineBookingEnabled}
              onChange={(e) => setOnlineBookingEnabled(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 accent-[#0F4C3A]"
            />
            Online Booking Enabled
          </label>

          <label className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50/70 px-4 h-10 text-sm font-semibold text-slate-800 cursor-pointer">
            <input
              type="checkbox"
              disabled={!canEditSettings}
              checked={aiSupportEnabled}
              onChange={(e) => setAiSupportEnabled(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 accent-[#0F4C3A]"
            />
            AI Support Enabled
          </label>

          <div>
            <label className={LABEL_CLS}>Hold Hours</label>
            <input
              type="number"
              min={1}
              max={168}
              disabled={!canEditSettings}
              value={reviewHoldHours}
              onChange={(e) => setReviewHoldHours(Number(e.target.value))}
              className={INPUT_CLS}
            />
          </div>

          <div>
            <label className={LABEL_CLS}>Visit Cutoff (min)</label>
            <input
              type="number"
              min={15}
              max={2880}
              disabled={!canEditSettings}
              value={reviewCutoffMinutes}
              onChange={(e) => setReviewCutoffMinutes(Number(e.target.value))}
              className={INPUT_CLS}
            />
          </div>

          <div>
            <label className={LABEL_CLS}>Calendar Adapter</label>
            <select
              disabled={!canEditSettings}
              value={calendarProvider}
              onChange={(e) => setCalendarProvider(e.target.value as "google" | "none")}
              className={INPUT_CLS}
            >
              <option value="google">Google Calendar Adapter</option>
              <option value="none">Native Clinic Calendar Only</option>
            </select>
          </div>

          <div>
            <label className={LABEL_CLS}>Email Adapter</label>
            <select
              disabled={!canEditSettings}
              value={emailProvider}
              onChange={(e) => setEmailProvider(e.target.value as "gmail" | "resend")}
              className={INPUT_CLS}
            >
              <option value="resend">Resend Transactional Adapter</option>
              <option value="gmail">Gmail API OAuth Adapter</option>
            </select>
          </div>

          <div>
            <label className={LABEL_CLS}>Front-Desk Alert Email</label>
            <input
              type="email"
              disabled={!canEditSettings}
              value={frontDeskAlertEmail}
              onChange={(e) => setFrontDeskAlertEmail(e.target.value)}
              placeholder="frontdesk@drcrisferrari.com"
              className={INPUT_CLS}
            />
          </div>

          <div>
            <label className={LABEL_CLS}>Front-Desk Alert Phone (E.164)</label>
            <input
              type="tel"
              disabled={!canEditSettings}
              value={frontDeskAlertPhone}
              onChange={(e) => setFrontDeskAlertPhone(e.target.value)}
              placeholder="+13106425999"
              className={INPUT_CLS}
            />
          </div>

          <label className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50/70 px-4 h-10 text-sm font-semibold text-slate-800 cursor-pointer">
            <input
              type="checkbox"
              disabled={!canEditSettings}
              checked={smsAlertsEnabled}
              onChange={(e) => setSmsAlertsEnabled(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 accent-[#0F4C3A]"
            />
            Twilio Front-Desk SMS Alerts
          </label>

          <label className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50/70 px-4 h-10 text-sm font-semibold text-slate-800 cursor-pointer">
            <input
              type="checkbox"
              disabled={!canEditSettings}
              checked={smsRemindersEnabled}
              onChange={(e) => setSmsRemindersEnabled(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 accent-[#0F4C3A]"
            />
            Patient SMS Reminders (Opt-In)
          </label>

          {canEditSettings && (
            <div className="sm:col-span-2 lg:col-span-4 flex justify-end pt-3 border-t border-slate-100">
              <button
                type="submit"
                disabled={busy}
                className="h-10 rounded-xl bg-[#0F4C3A] px-5 text-sm font-semibold text-white shadow-xs transition hover:bg-[#135D47] disabled:opacity-50 cursor-pointer"
              >
                Save Settings
              </button>
            </div>
          )}
        </form>
      </section>

      {/* Google Calendar & Gmail OAuth Connections */}
      {canEditSettings && (
        <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-2xs space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Google Calendar &amp; Gmail Adapter Connections
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                Connect Google OAuth2 for two-way Google Calendar sync and Gmail API sending, or subscribe via a private .ics feed.
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5">
              <a
                href="/api/staff/integrations/google/connect?mode=both"
                className="inline-flex h-10 items-center rounded-xl bg-[#0F4C3A] px-4 text-xs font-semibold text-white shadow-xs hover:bg-[#135D47]"
              >
                Connect Google Calendar &amp; Gmail
              </a>
              <button
                type="button"
                disabled={busy}
                onClick={rotateIcsFeed}
                className="inline-flex h-10 items-center rounded-xl border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
              >
                Generate Private .ics Feed
              </button>
            </div>
          </div>

          {icsFeedUrl && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs text-emerald-900">
              <p className="font-bold">Private .ics Feed URL (Subscribe in Google/Apple Calendar):</p>
              <code className="mt-1 block break-all font-mono text-[11px]">{icsFeedUrl}</code>
            </div>
          )}

          {integrations.length === 0 ? (
            <p className="text-xs text-slate-500">
              No Google OAuth connections configured yet. Using native clinic calendar and configured fallback email adapter.
            </p>
          ) : (
            <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
              {integrations.map((conn) => (
                <div
                  key={conn.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs"
                >
                  <div>
                    <p className="font-bold text-slate-900">
                      {conn.vendor === "google_calendar" ? "Google Calendar" : "Gmail API"} &middot;{" "}
                      {conn.account_email || conn.external_resource_name}
                    </p>
                    <p className="text-slate-600 mt-0.5">
                      Direction: {conn.sync_direction}
                      {conn.last_synced_at ? ` · Last synced ${formatClinicDateTime(conn.last_synced_at, timezone)}` : ""}
                      {conn.last_error ? ` · Error: ${conn.last_error}` : ""}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => disconnectIntegration(conn.id)}
                    className="h-8 rounded-lg border border-rose-200 bg-rose-50 px-3 text-xs font-semibold text-rose-700 hover:bg-rose-100 cursor-pointer"
                  >
                    Disconnect
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Services */}
      <section className="rounded-2xl border border-slate-200/80 bg-white shadow-2xs overflow-hidden">
        <div className="border-b border-slate-200 px-6 py-4 flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Service Booking Rules
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Toggle each procedure between instant confirmation and manual staff review.
            </p>
          </div>
          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
            {services.length} Services
          </span>
        </div>

        <div className="divide-y divide-slate-100">
          {services.map((svc) => {
            const isAuto = svc.booking_mode === "auto_confirm";
            return (
              <div
                key={svc.id}
                className="px-6 py-4 flex flex-wrap items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors"
              >
                <div>
                  <div className="flex items-center gap-2.5">
                    <p className="font-bold text-slate-900 text-sm">{svc.name}</p>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                        isAuto
                          ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                          : "border-amber-200 bg-amber-50 text-amber-800"
                      }`}
                    >
                      {isAuto ? "Auto-Confirm" : "Staff Review"}
                    </span>
                  </div>
                  <p className="text-xs font-medium text-slate-600 tabular-nums mt-1">
                    {svc.duration_minutes}m duration · {svc.buffer_minutes}m buffer ·{" "}
                    {svc.min_notice_minutes}m minimum notice
                  </p>
                </div>

                {canEditSettings && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      saveService({
                        ...svc,
                        booking_mode: isAuto ? "staff_review" : "auto_confirm",
                      })
                    }
                    className="h-9 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-800 shadow-2xs transition hover:bg-slate-50 hover:border-slate-300 disabled:opacity-50 cursor-pointer"
                  >
                    {isAuto ? "Switch to Review" : "Switch to Auto"}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Closures / Exceptions */}
      <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-2xs space-y-5">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            Schedule Exceptions &amp; Closures
          </h2>
          <p className="text-xs text-slate-600 mt-0.5">
            Block holiday closures, provider out-of-office ranges, or extended availability windows.
          </p>
        </div>

        {canEditSettings && (
          <form onSubmit={addException} className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <select
              value={excKind}
              onChange={(e) =>
                setExcKind(e.target.value as "closure" | "block" | "extended_hours")
              }
              className={INPUT_CLS}
            >
              <option value="closure">Closure</option>
              <option value="block">Staff Block</option>
              <option value="extended_hours">Extended Hours</option>
            </select>
            <input
              type="datetime-local"
              required
              value={excStart}
              onChange={(e) => setExcStart(e.target.value)}
              className={INPUT_CLS}
            />
            <input
              type="datetime-local"
              required
              value={excEnd}
              onChange={(e) => setExcEnd(e.target.value)}
              className={INPUT_CLS}
            />
            <select
              value={excProviderId}
              onChange={(e) => setExcProviderId(e.target.value)}
              className={INPUT_CLS}
            >
              <option value="">All Providers</option>
              {providers.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.display_name}
                </option>
              ))}
            </select>
            <div className="flex gap-2">
              <input
                value={excReason}
                onChange={(e) => setExcReason(e.target.value)}
                placeholder="Reason..."
                className={INPUT_CLS}
              />
              <button
                type="submit"
                disabled={busy}
                className="h-10 rounded-xl bg-[#0F4C3A] px-4 text-sm font-semibold text-white hover:bg-[#135D47] shrink-0 disabled:opacity-50 cursor-pointer"
              >
                Add
              </button>
            </div>
          </form>
        )}

        {exceptions.length === 0 ? (
          <p className="text-sm text-slate-600">No schedule exceptions configured.</p>
        ) : (
          <div className="divide-y divide-slate-100 text-sm">
            {exceptions.map((ex) => (
              <div key={ex.id} className="py-3 flex flex-wrap justify-between gap-4">
                <span className="tabular-nums text-slate-800 font-medium">
                  <strong className="uppercase text-[#0F4C3A]">{ex.kind}</strong> ·{" "}
                  {formatClinicDateTime(ex.starts_at, timezone)} –{" "}
                  {formatClinicDateTime(ex.ends_at, timezone)}
                </span>
                <span className="text-slate-600">{ex.reason}</span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Admin Team, Invitations & MFA */}
      {isAdmin && (
        <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-2xs space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Team Access &amp; Invitations
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                Sending invitations or revoking staff access requires MFA (AAL2).
              </p>
            </div>
            {!hasMfa && !enrollData && (
              <button
                type="button"
                disabled={busy}
                onClick={startMfaEnroll}
                className="h-10 rounded-xl border border-amber-300 bg-amber-50 px-4 text-sm font-semibold text-amber-900 hover:bg-amber-100 disabled:opacity-50 cursor-pointer"
              >
                Enroll / Verify MFA (AAL2)
              </button>
            )}
          </div>

          {enrollData && (
            <form
              onSubmit={verifyMfaEnroll}
              className="rounded-2xl border border-slate-200 bg-slate-50 p-5 space-y-3.5"
            >
              <p className="text-sm font-semibold text-slate-900">
                Scan QR code or enter secret:{" "}
                <code className="font-[family-name:var(--font-portal-mono)] text-xs bg-white px-2.5 py-1 rounded-lg border border-slate-200">
                  {enrollData.secret}
                </code>
              </p>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={enrollData.qrCode}
                alt="Authenticator QR Code"
                className="h-32 w-32 rounded-xl bg-white p-2 border border-slate-200"
              />
              <div className="flex gap-2.5 max-w-xs">
                <input
                  value={totpCode}
                  onChange={(e) => setTotpCode(e.target.value)}
                  placeholder="6-digit code"
                  maxLength={6}
                  required
                  className={INPUT_CLS}
                />
                <button
                  type="submit"
                  disabled={busy}
                  className="h-10 rounded-xl bg-[#0F4C3A] px-4 text-sm font-semibold text-white shrink-0 cursor-pointer"
                >
                  Verify
                </button>
              </div>
            </form>
          )}

          <form onSubmit={sendInvite} className="grid sm:grid-cols-3 gap-3">
            <input
              type="email"
              required
              disabled={!hasMfa || busy}
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              placeholder="Staff email address"
              className={INPUT_CLS}
            />
            <select
              disabled={!hasMfa || busy}
              value={inviteRole}
              onChange={(e) =>
                setInviteRole(e.target.value as "staff" | "manager")
              }
              className={INPUT_CLS}
            >
              <option value="staff">Staff</option>
              <option value="manager">Manager</option>
            </select>
            <button
              type="submit"
              disabled={!hasMfa || busy}
              className="h-10 rounded-xl bg-[#0F4C3A] px-4 text-sm font-semibold text-white hover:bg-[#135D47] disabled:opacity-40 cursor-pointer"
            >
              Send Invitation
            </button>
          </form>

          {createdInviteLink && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900 break-all">
              Invite path:{" "}
              <code className="font-[family-name:var(--font-portal-mono)] font-semibold">
                {createdInviteLink}
              </code>
            </div>
          )}

          <div className="grid md:grid-cols-2 gap-6 pt-1">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 mb-2.5">
                Invitations
              </h3>
              {invitations.length === 0 ? (
                <p className="text-sm text-slate-600">No invitations sent.</p>
              ) : (
                <div className="divide-y divide-slate-100 text-sm">
                  {invitations.map((inv) => (
                    <div
                      key={inv.id}
                      className="py-2.5 flex items-center justify-between gap-2"
                    >
                      <div>
                        <p className="font-semibold text-slate-900">
                          {inv.email}{" "}
                          <span className="text-xs font-medium text-slate-600">
                            ({inv.role})
                          </span>
                        </p>
                        <p className="text-xs font-semibold uppercase text-slate-500">
                          {inv.status}
                        </p>
                      </div>
                      {hasMfa && ["pending", "expired"].includes(inv.status) && (
                        <div className="flex gap-3 text-xs font-semibold">
                          <button
                            type="button"
                            onClick={() => manageInvite("resend", inv.id)}
                            className="text-[#0F4C3A] hover:underline cursor-pointer"
                          >
                            Resend
                          </button>
                          {inv.status === "pending" && (
                            <button
                              type="button"
                              onClick={() => manageInvite("revoke", inv.id)}
                              className="text-rose-700 hover:underline cursor-pointer"
                            >
                              Revoke
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 mb-2.5">
                Active Memberships
              </h3>
              <div className="divide-y divide-slate-100 text-sm">
                {memberships.map((m) => (
                  <div
                    key={m.id}
                    className="py-2.5 flex items-center justify-between gap-2"
                  >
                    <div>
                      <p className="font-[family-name:var(--font-portal-mono)] text-xs font-semibold text-slate-800">
                        {m.user_id}
                      </p>
                      <p className="text-xs font-semibold uppercase text-slate-600 mt-0.5">
                        {m.role} · {m.status}
                      </p>
                    </div>
                    {hasMfa && m.status === "active" && m.user_id !== currentUserId && (
                      <button
                        type="button"
                        onClick={() => revokeMember(m.user_id)}
                        className="text-xs font-semibold text-rose-700 hover:underline cursor-pointer"
                      >
                        Revoke
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="pt-2 border-t border-slate-100">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 mb-2.5">
              Recent Security Audit Events
            </h3>
            {auditEvents.length === 0 ? (
              <p className="text-sm text-slate-600">No audit events recorded.</p>
            ) : (
              <div className="divide-y divide-slate-100 text-sm">
                {auditEvents.map((ev) => (
                  <div key={ev.id} className="py-2.5 flex justify-between gap-4">
                    <span className="font-semibold text-slate-800">
                      {ev.action} ({ev.entity_type})
                    </span>
                    <span className="text-xs font-medium text-slate-500 tabular-nums">
                      {formatClinicDateTime(ev.created_at, timezone)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
