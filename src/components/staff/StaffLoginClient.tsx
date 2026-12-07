"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

const INPUT_CLS =
  "h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 shadow-2xs transition focus:border-[#135D47] focus:outline-none focus:ring-2 focus:ring-[#135D47]/15";

export default function StaffLoginClient() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const [mfaStep, setMfaStep] = useState<{
    factorId: string;
    code: string;
  } | null>(null);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/staff/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.message ?? "Sign in failed.");
        return;
      }

      if (data.nextLevel === "aal2" && data.aal !== "aal2") {
        const mfaRes = await fetch("/api/staff/auth/mfa");
        const mfaData = await mfaRes.json();
        const verifiedFactor = (mfaData.totpFactors ?? []).find(
          (f: { status: string }) => f.status === "verified"
        );
        if (verifiedFactor) {
          setMfaStep({ factorId: verifiedFactor.id, code: "" });
          return;
        }
      }

      router.push("/staff");
      router.refresh();
    } catch {
      setError("Network error while signing in.");
    } finally {
      setLoading(false);
    }
  }

  async function handleMfaVerify(e: React.FormEvent) {
    e.preventDefault();
    if (!mfaStep) return;
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/staff/auth/mfa", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "verify",
          factorId: mfaStep.factorId,
          code: mfaStep.code,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.message ?? "Invalid authenticator code.");
        return;
      }
      router.push("/staff");
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F4F7F6] px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-slate-200/80 bg-white p-8 shadow-sm">
        <div className="mb-7">
          <div className="flex items-center gap-3 mb-5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0F4C3A] text-sm font-bold text-white shadow-xs">
              CF
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#0F4C3A]">
                Booking Admin Portal
              </p>
              <p className="text-xs text-slate-600">
                Culver City Family Dental Center
              </p>
            </div>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            {mfaStep ? "Two-Factor Verification" : "Sign in to your account"}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            {mfaStep
              ? "Enter the 6-digit code from your authenticator app."
              : "Use your clinic staff credentials to access scheduling and operations."}
          </p>
        </div>

        {error && (
          <div className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800">
            {error}
          </div>
        )}

        {mfaStep ? (
          <form onSubmit={handleMfaVerify} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1.5">
                Authenticator Code
              </label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                required
                value={mfaStep.code}
                onChange={(e) =>
                  setMfaStep({ ...mfaStep, code: e.target.value })
                }
                placeholder="000000"
                className={`${INPUT_CLS} text-center tracking-widest font-[family-name:var(--font-portal-mono)]`}
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="h-11 w-full rounded-xl bg-[#0F4C3A] text-sm font-semibold text-white shadow-xs transition hover:bg-[#135D47] disabled:opacity-50 cursor-pointer"
            >
              {loading ? "Verifying..." : "Verify Code"}
            </button>
          </form>
        ) : (
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1.5">
                Work Email
              </label>
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="staff@culvercitydental.example.com"
                className={INPUT_CLS}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1.5">
                Password
              </label>
              <input
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={INPUT_CLS}
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="h-11 w-full rounded-xl bg-[#0F4C3A] text-sm font-semibold text-white shadow-xs transition hover:bg-[#135D47] disabled:opacity-50 cursor-pointer"
            >
              {loading ? "Signing in..." : "Sign In"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
