"use client";

import Link from "next/link";
import { useState } from "react";

function useAdminBasePath() {
  if (typeof window === "undefined") return "admin";
  const seg = window.location.pathname.split("/")[1];
  return seg || "admin";
}

export default function AdminProfilePage() {
  const basePath = useAdminBasePath();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function onChangePassword(e: React.FormEvent) {
    e.preventDefault();
    setMessage(null);
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/admin/password", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(data?.error || "Failed to change password.");
      }
      setMessage("Password updated.");
      setCurrentPassword("");
      setNewPassword("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to change password.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="admin-card p-6">
        <div className="text-sm font-semibold">Admin Profile</div>
        <div className="mt-1 text-xs text-white/55">
          Change the admin password (default is{" "}
          <span className="font-medium text-white/80">admin</span>).
        </div>
      </div>

      <div className="admin-card p-6">
        <form className="space-y-4" onSubmit={onChangePassword}>
          <label className="block">
            <div className="text-xs font-medium text-white/75">Current password</div>
            <input
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="admin-input mt-2 h-11"
              autoComplete="current-password"
            />
          </label>

          <label className="block">
            <div className="text-xs font-medium text-white/75">New password</div>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="admin-input mt-2 h-11"
              autoComplete="new-password"
            />
          </label>

          {message ? (
            <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-100">
              {message}
            </div>
          ) : null}
          {error ? (
            <div className="rounded-2xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-xs text-red-200">
              {error}
            </div>
          ) : null}

          <button
            disabled={submitting}
            className="admin-btn-primary h-11 px-5"
          >
            {submitting ? "Updating..." : "Update password"}
          </button>
        </form>
      </div>

      <div className="admin-card p-6">
        <div className="text-sm font-semibold text-white/85">2FA (Authenticator)</div>
        <div className="mt-1 text-xs text-white/55">
          Set up, activate, or deactivate two-factor authentication in{" "}
          <Link
            href={`/${basePath}/settings/integrations`}
            className="font-medium text-white/75 underline hover:text-white"
          >
            Integrations
          </Link>
          .
        </div>
      </div>
    </div>
  );
}

