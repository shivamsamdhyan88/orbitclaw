"use client";

import { useState } from "react";

export default function AdminAuthSettingsPage() {
  const [clientId, setClientId] = useState("");
  const [clientSecret, setClientSecret] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function onSave(e: React.FormEvent) {
    e.preventDefault();
    setMessage(null);
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/admin/env", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          GOOGLE_CLIENT_ID: clientId,
          GOOGLE_CLIENT_SECRET: clientSecret,
        }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(data?.error || "Failed to save.");
      }
      setMessage("Saved to .env.local. Restart the dev server to apply changes.");
      setClientSecret("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to save.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="admin-card p-6">
        <div className="text-sm font-semibold">Auth</div>
        <div className="mt-1 text-xs text-white/55">
          Add Google OAuth keys for NextAuth. These are written to{" "}
          <span className="font-mono text-white/70">.env.local</span> (ignored by git).
        </div>
      </div>

      <div className="admin-card p-6">
        <form className="space-y-4" onSubmit={onSave}>
          <label className="block">
            <div className="text-xs font-medium text-[#878ea0]">Google Client ID</div>
            <input
              value={clientId}
              onChange={(e) => setClientId(e.target.value)}
              placeholder="xxxxx.apps.googleusercontent.com"
              className="admin-input mt-2 h-11"
              autoComplete="off"
            />
          </label>

          <label className="block">
            <div className="text-xs font-medium text-[#878ea0]">
              Google Client Secret
            </div>
            <input
              value={clientSecret}
              onChange={(e) => setClientSecret(e.target.value)}
              placeholder="GOCSPX-..."
              className="admin-input mt-2 h-11"
              autoComplete="off"
            />
          </label>

          {message ? (
            <div className="rounded border border-emerald-500/20 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-100">
              {message}
            </div>
          ) : null}
          {error ? (
            <div className="rounded border border-red-500/20 bg-red-500/10 px-4 py-3 text-xs text-red-200">
              {error}
            </div>
          ) : null}

          <button
            disabled={submitting}
            className="admin-btn-primary h-11 px-5"
          >
            {submitting ? "Saving..." : "Save"}
          </button>
        </form>
      </div>
    </div>
  );
}

