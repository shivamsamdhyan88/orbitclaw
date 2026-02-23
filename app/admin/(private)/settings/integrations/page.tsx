"use client";

import { useEffect, useState } from "react";

export default function AdminSettingsIntegrationsPage() {
  const [twoFaEnabled, setTwoFaEnabled] = useState<boolean | null>(null);
  const [setupQr, setSetupQr] = useState<string | null>(null);
  const [setupSecret, setSetupSecret] = useState<string | null>(null);
  const [setupCode, setSetupCode] = useState("");
  const [disablePassword, setDisablePassword] = useState("");
  const [disableCode, setDisableCode] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const res = await fetch("/api/admin/2fa/status", { cache: "no-store" });
      if (!res.ok) {
        if (!cancelled) setTwoFaEnabled(false);
        return;
      }
      const data = (await res.json().catch(() => null)) as { enabled?: boolean } | null;
      if (!cancelled) setTwoFaEnabled(!!data?.enabled);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  async function onStart2fa() {
    setMessage(null);
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/admin/2fa/setup", { method: "POST" });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(data?.error || "Failed to start 2FA setup.");
      }
      const data = (await res.json().catch(() => null)) as
        | { qrDataUrl?: string; secret?: string }
        | null;
      setSetupQr(data?.qrDataUrl ?? null);
      setSetupSecret(data?.secret ?? null);
      setMessage(
        "Scan the QR code in Google Authenticator, then enter the 6-digit code to enable."
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to start 2FA setup.");
    } finally {
      setSubmitting(false);
    }
  }

  async function onEnable2fa(e: React.FormEvent) {
    e.preventDefault();
    setMessage(null);
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/admin/2fa/enable", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ code: setupCode }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(data?.error || "Failed to enable 2FA.");
      }
      setTwoFaEnabled(true);
      setSetupQr(null);
      setSetupSecret(null);
      setSetupCode("");
      setMessage("2FA enabled. Next admin login will require your Authenticator code.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to enable 2FA.");
    } finally {
      setSubmitting(false);
    }
  }

  async function onDisable2fa(e: React.FormEvent) {
    e.preventDefault();
    setMessage(null);
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/admin/2fa/disable", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ currentPassword: disablePassword, code: disableCode }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(data?.error || "Failed to disable 2FA.");
      }
      setTwoFaEnabled(false);
      setDisablePassword("");
      setDisableCode("");
      setMessage("2FA disabled.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to disable 2FA.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="admin-card p-6">
        <div className="text-sm font-semibold">Integrations</div>
        <div className="mt-1 text-xs text-white/55">
          Manage authentication and security integrations for the admin panel.
        </div>
      </div>

      <div className="admin-card p-6">
        <div className="text-sm font-semibold text-white/90">
          2FA (Google Authenticator)
        </div>
        <div className="mt-1 text-xs text-white/55">
          Enable TOTP to require an authenticator code when signing in. You can activate or
          deactivate it here.
        </div>

        <div className="mt-4">
          {twoFaEnabled === null ? (
            <div className="text-xs text-white/55">Loading...</div>
          ) : twoFaEnabled ? (
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <span className="inline-flex h-2 w-2 rounded-full bg-emerald-500" />
                <span className="text-xs font-medium text-white/90">Active</span>
              </div>
              <form className="space-y-3" onSubmit={onDisable2fa}>
                <label className="block">
                  <div className="text-xs font-medium text-white/75">
                    Current password
                  </div>
                  <input
                    type="password"
                    value={disablePassword}
                    onChange={(e) => setDisablePassword(e.target.value)}
                    className="admin-input mt-2 h-11"
                  />
                </label>
                <label className="block">
                  <div className="text-xs font-medium text-white/75">
                    Authenticator code
                  </div>
                  <input
                    value={disableCode}
                    onChange={(e) => setDisableCode(e.target.value)}
                    inputMode="numeric"
                    placeholder="123456"
                    className="admin-input mt-2 h-11"
                  />
                </label>
                <button
                  disabled={submitting}
                  className="admin-btn admin-btn-danger h-11 px-5"
                >
                  {submitting ? "Working..." : "Deactivate 2FA"}
                </button>
              </form>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <span className="inline-flex h-2 w-2 rounded-full bg-white/30" />
                <span className="text-xs font-medium text-white/90">Inactive</span>
              </div>

              {!setupQr ? (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={onStart2fa}
                  className="admin-btn-primary h-11 px-5"
                >
                  {submitting ? "Generating..." : "Set up 2FA"}
                </button>
              ) : (
                <div className="space-y-4">
                  <div className="admin-card p-4">
                    <div className="text-xs text-white/70">Scan this QR code</div>
                    <img
                      src={setupQr}
                      alt="2FA QR"
                      className="mt-3 w-48 rounded bg-white p-2"
                    />
                    {setupSecret ? (
                      <div className="mt-3 text-[11px] text-white/55">
                        Manual key:{" "}
                        <span className="font-mono text-white/75">
                          {setupSecret}
                        </span>
                      </div>
                    ) : null}
                  </div>

                  <form className="space-y-3" onSubmit={onEnable2fa}>
                    <label className="block">
                      <div className="text-xs font-medium text-white/75">
                        Enter the 6-digit code to activate
                      </div>
                      <input
                        value={setupCode}
                        onChange={(e) => setSetupCode(e.target.value)}
                        inputMode="numeric"
                        placeholder="123456"
                        className="admin-input mt-2 h-11"
                      />
                    </label>
                    <button
                      disabled={submitting}
                      className="admin-btn-primary h-11 px-5"
                    >
                      {submitting ? "Activating..." : "Activate 2FA"}
                    </button>
                  </form>
                </div>
              )}
            </div>
          )}
        </div>

        {message ? (
          <div className="mt-4 rounded border border-emerald-500/20 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-100">
            {message}
          </div>
        ) : null}
        {error ? (
          <div className="mt-4 rounded border border-red-500/20 bg-red-500/10 px-4 py-3 text-xs text-red-200">
            {error}
          </div>
        ) : null}
      </div>
    </div>
  );
}
