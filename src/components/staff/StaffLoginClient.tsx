"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

const INPUT_CLS =
  "h-10 w-full rounded-lg border border-slate-300 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-[#0055D4] focus:outline-none focus:ring-2 focus:ring-[#0055D4]/15";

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
    <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC] px-4 py-12">
      <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-8">
        <div className="mb-7">
          <div className="flex items-center gap-3 mb-5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#0055D4] text-xs font-bold text-white">
              CF
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#0055D4]">
                Booking Admin Portal
              </p>
              <p className="text-xs text-slate-500">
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
              className="h-10 w-full rounded-lg bg-[#0055D4] text-sm font-semibold text-white transition hover:bg-[#0044AD] disabled:opacity-50 cursor-pointer"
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
              className="h-10 w-full rounded-lg bg-[#0055D4] text-sm font-semibold text-white transition hover:bg-[#0044AD] disabled:opacity-50 cursor-pointer"
            >
              {loading ? "Signing in..." : "Sign In"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
