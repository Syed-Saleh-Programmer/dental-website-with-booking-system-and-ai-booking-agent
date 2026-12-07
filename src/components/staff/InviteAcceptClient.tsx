"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

const INPUT_CLS =
  "h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 shadow-2xs transition focus:border-[#135D47] focus:outline-none focus:ring-2 focus:ring-[#135D47]/15";

export default function InviteAcceptClient({
  token,
  signedInEmail,
}: {
  token: string;
  signedInEmail: string | null;
}) {
  const router = useRouter();
  const [email, setEmail] = useState(signedInEmail ?? "");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function handleAccept(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/staff/invitations/accept", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          signedInEmail
            ? { token }
            : { token, email: email.trim(), password }
        ),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.message ?? "Unable to accept invitation.");
        return;
      }
      setSuccess(`Membership activated (${data.role}).`);
      setTimeout(() => {
        router.push("/staff");
        router.refresh();
      }, 600);
    } catch {
      setError("Network error accepting invitation.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F4F7F6] px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-slate-200/80 bg-white p-8 shadow-sm">
        <div className="flex items-center gap-3 mb-5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0F4C3A] text-sm font-bold text-white shadow-xs">
            CF
          </div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#0F4C3A]">
            Staff Invitation
          </span>
        </div>

        <h1 className="text-2xl font-bold tracking-tight text-slate-900 mb-1">
          Accept Clinic Access
        </h1>
        <p className="text-sm text-slate-600 mb-6">
          {signedInEmail
            ? `Signed in as ${signedInEmail}`
            : "Sign in with the invited email address."}
        </p>

        {!token && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm font-medium text-amber-900">
            Invitation token missing from URL.
          </div>
        )}

        {error && (
          <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800">
            {error}
          </div>
        )}

        {success && (
          <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
            {success}
          </div>
        )}

        {token && (
          <form onSubmit={handleAccept} className="space-y-4">
            {!signedInEmail && (
              <>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1.5">
                    Invited Email
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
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
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className={INPUT_CLS}
                  />
                </div>
              </>
            )}

            <button
              type="submit"
              disabled={loading}
              className="h-11 w-full rounded-xl bg-[#0F4C3A] text-sm font-semibold text-white shadow-xs transition hover:bg-[#135D47] disabled:opacity-50 cursor-pointer"
            >
              {loading ? "Activating Access..." : "Activate Access"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
