"use client";

import { useState, useEffect } from "react";
import Link from "next/link";

export default function ResetPasswordPage() {
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [enabled, setEnabled] = useState(true);

  useEffect(() => {
    fetch("/api/site-settings")
      .then((r) => r.json())
      .then((d: { resetPasswordEnabled?: boolean }) => setEnabled(d.resetPasswordEnabled !== false))
      .catch(() => {});
  }, []);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setMessage(null);
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/send-reset", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = (await res.json().catch(() => null)) as { error?: string } | null;
      if (!res.ok) throw new Error(data?.error || "Failed");
      setMessage("If an account exists with that email, you will receive a reset link.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to send reset.");
    } finally {
      setSubmitting(false);
    }
  }

  if (!enabled) {
    return (
      <div className="min-h-screen bg-[#0f1419] text-white flex items-center justify-center">
        <div className="text-center">
          <div className="text-sm text-white/70">Password reset is not available.</div>
          <Link href="/login" className="mt-4 inline-block text-xs text-white/60 hover:text-white underline">
            Back to login
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0f1419] text-white">
      <div className="mx-auto w-full max-w-md px-5 py-16">
        <div className="rounded-2xl oc-card-outline bg-transparent p-6">
          <div className="text-lg font-semibold tracking-tight">Reset password</div>
          <div className="mt-1 text-xs text-white/55">
            Enter your email to receive a reset link.
          </div>

          <form className="mt-6 space-y-4" onSubmit={onSubmit}>
            <label className="block">
              <div className="text-xs font-medium text-white/75">Email</div>
              <input
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                type="email"
                required
                className="mt-2 h-11 w-full rounded-xl bg-white/[0.06] px-4 text-sm text-white outline-none focus:ring-2 focus:ring-emerald-500/50"
              />
            </label>

            {message && <div className="rounded-xl bg-emerald-500/15 px-4 py-3 text-xs text-emerald-100">{message}</div>}
            {error && <div className="rounded-xl bg-red-500/15 px-4 py-3 text-xs text-red-200">{error}</div>}

            <button
              disabled={submitting}
              className="inline-flex h-11 w-full items-center justify-center rounded-xl bg-emerald-500 px-4 text-sm font-semibold text-white transition hover:bg-emerald-400 disabled:opacity-70 shadow-lg shadow-emerald-500/25"
            >
              {submitting ? "Sending..." : "Send reset link"}
            </button>
          </form>

          <div className="mt-4 text-[11px] text-white/40">
            <Link href="/login" className="text-white/70 hover:text-white underline">
              Back to login
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
