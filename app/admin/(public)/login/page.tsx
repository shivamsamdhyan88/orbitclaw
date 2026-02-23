"use client";

import { useState } from "react";

export default function AdminLoginPage() {
  const [email, setEmail] = useState("admin@local");
  const [password, setPassword] = useState("admin");
  const [totpCode, setTotpCode] = useState("");
  const [needs2fa, setNeeds2fa] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email, password, totpCode: totpCode.trim() || undefined }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as
          | { error?: string; twoFactorRequired?: boolean }
          | null;
        setNeeds2fa(!!data?.twoFactorRequired);
        throw new Error(data?.error || "Login failed.");
      }
      const base = typeof window !== "undefined" ? window.location.pathname.split("/")[1] || "admin" : "admin";
      window.location.href = `/${base}`;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Login failed.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-white px-5 pt-16">
      <div className="mx-auto w-full max-w-sm">
        <form className="space-y-5" onSubmit={onSubmit}>
          <label className="block">
            <div className="text-sm font-semibold text-gray-800 mb-1.5">Username</div>
            <input
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="h-11 w-full rounded-lg border border-gray-200 bg-[#E9F0F8] px-4 text-sm text-gray-900 placeholder:text-gray-500 outline-none focus:border-gray-300 focus:ring-1 focus:ring-gray-200"
              placeholder="admin@local"
              autoComplete="username"
            />
          </label>

          <label className="block">
            <div className="text-sm font-semibold text-gray-800 mb-1.5">Password</div>
            <input
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              type="password"
              className="h-11 w-full rounded-lg border border-gray-200 bg-[#E9F0F8] px-4 text-sm text-gray-900 placeholder:text-gray-500 outline-none focus:border-gray-300 focus:ring-1 focus:ring-gray-200"
              placeholder="••••••••"
              autoComplete="current-password"
            />
          </label>

          {needs2fa ? (
            <label className="block">
              <div className="text-sm font-semibold text-gray-800 mb-1.5">
                2FA code (Google Authenticator)
              </div>
              <input
                value={totpCode}
                onChange={(e) => setTotpCode(e.target.value)}
                inputMode="numeric"
                placeholder="123456"
                className="h-11 w-full rounded-lg border border-gray-200 bg-[#E9F0F8] px-4 text-sm text-gray-900 placeholder:text-gray-500 outline-none focus:border-gray-300 focus:ring-1 focus:ring-gray-200"
                autoComplete="one-time-code"
              />
            </label>
          ) : null}

          {error ? (
            <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          ) : null}

          <button
            type="submit"
            disabled={submitting}
            className="h-11 w-full rounded-lg bg-[#3D8DC5] px-4 text-sm font-semibold text-white transition hover:bg-[#3579b0] disabled:opacity-70"
          >
            {submitting ? "Signing in..." : "Sign in"}
          </button>
        </form>
      </div>
    </div>
  );
}

