"use client";

import { useState, useEffect } from "react";

export function SettingsClient() {
  const [totpEnabled, setTotpEnabled] = useState(false);
  const [step, setStep] = useState<"idle" | "setup" | "verify" | "disable">("idle");
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [secret, setSecret] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetch("/api/app/2fa/status")
      .then((r) => r.ok ? r.json() : { enabled: false })
      .then((d: { enabled?: boolean }) => setTotpEnabled(!!d.enabled))
      .catch(() => {});
  }, []);

  async function start2FASetup() {
    setError(null);
    setMessage(null);
    setBusy(true);
    try {
      const res = await fetch("/api/app/2fa/setup", { method: "POST" });
      const data = (await res.json().catch(() => null)) as { qrDataUrl?: string; secret?: string } | null;
      if (!res.ok) throw new Error("Setup failed");
      setQrDataUrl(data?.qrDataUrl ?? null);
      setSecret(data?.secret ?? null);
      setStep("setup");
    } catch {
      setError("Failed to start 2FA setup");
    } finally {
      setBusy(false);
    }
  }

  async function verify2FA() {
    setError(null);
    setBusy(true);
    try {
      const res = await fetch("/api/app/2fa/verify", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ code: code.trim() }),
      });
      const data = (await res.json().catch(() => null)) as { error?: string } | null;
      if (!res.ok) throw new Error(data?.error || "Verification failed");
      setTotpEnabled(true);
      setStep("idle");
      setCode("");
      setMessage("2FA enabled successfully.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Verification failed");
    } finally {
      setBusy(false);
    }
  }

  async function disable2FA() {
    setError(null);
    if (!password.trim()) {
      setError("Enter your password to disable 2FA.");
      return;
    }
    setBusy(true);
    try {
      const res = await fetch("/api/app/2fa/disable", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = (await res.json().catch(() => null)) as { error?: string } | null;
      if (!res.ok) throw new Error(data?.error || "Failed to disable");
      setTotpEnabled(false);
      setStep("idle");
      setPassword("");
      setMessage("2FA disabled.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to disable 2FA");
    } finally {
      setBusy(false);
    }
  }

  async function changePassword(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setMessage(null);
    const form = e.target as HTMLFormElement;
    const currentPassword = (form.elements.namedItem("currentPassword") as HTMLInputElement)?.value ?? "";
    const newPassword = (form.elements.namedItem("newPassword") as HTMLInputElement)?.value ?? "";
    const confirm = (form.elements.namedItem("confirmPassword") as HTMLInputElement)?.value ?? "";

    if (newPassword.length < 6) {
      setError("New password must be at least 6 characters.");
      return;
    }
    if (newPassword !== confirm) {
      setError("Passwords do not match.");
      return;
    }

    setBusy(true);
    try {
      const res = await fetch("/api/app/password", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = (await res.json().catch(() => null)) as { error?: string } | null;
      if (!res.ok) throw new Error(data?.error || "Failed to change password");
      form.reset();
      setMessage("Password changed successfully.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to change password");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-white/[0.03] shadow-lg shadow-black/10 p-6 backdrop-blur">
        <div className="text-sm font-semibold text-white/85">Change password</div>
        <form onSubmit={changePassword} className="mt-4 space-y-3 max-w-sm">
          <label className="block">
            <span className="text-xs text-white/55">Current password</span>
            <input
              name="currentPassword"
              type="password"
              required
              className="mt-1 h-11 w-full rounded-xl bg-white/[0.06] px-4 text-sm text-white"
            />
          </label>
          <label className="block">
            <span className="text-xs text-white/55">New password</span>
            <input
              name="newPassword"
              type="password"
              required
              minLength={6}
              className="mt-1 h-11 w-full rounded-xl bg-white/[0.06] px-4 text-sm text-white"
            />
          </label>
          <label className="block">
            <span className="text-xs text-white/55">Confirm new password</span>
            <input
              name="confirmPassword"
              type="password"
              required
              minLength={6}
              className="mt-1 h-11 w-full rounded-xl bg-white/[0.06] px-4 text-sm text-white"
            />
          </label>
          <button
            type="submit"
            disabled={busy}
            className="h-11 rounded-2xl bg-white px-4 text-sm font-semibold text-black hover:bg-white/90 disabled:opacity-60"
          >
            Change password
          </button>
        </form>
      </div>

      <div className="rounded-2xl bg-white/[0.03] shadow-lg shadow-black/10 p-6 backdrop-blur">
        <div className="text-sm font-semibold text-white/85">Two-factor authentication</div>
        <div className="mt-2 text-xs text-white/55">
          Add an extra layer of security with an authenticator app (Google Authenticator, Authy, etc.).
        </div>

        {totpEnabled ? (
          <div className="mt-4">
            <div className="inline-flex items-center gap-2 rounded-xl bg-emerald-500/15 px-3 py-2 text-sm text-emerald-100">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              2FA is enabled
            </div>
            {step === "disable" ? (
              <div className="mt-4 space-y-3 max-w-sm">
                <label className="block">
                  <span className="text-xs text-white/55">Enter your password to disable 2FA</span>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="mt-1 h-11 w-full rounded-xl bg-white/[0.06] px-4 text-sm text-white"
                  />
                </label>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={disable2FA}
                    disabled={busy}
                    className="h-11 rounded-xl bg-red-500/15 px-4 text-sm font-semibold text-red-200 hover:bg-red-500/15 disabled:opacity-60"
                  >
                    Disable 2FA
                  </button>
                  <button
                    type="button"
                    onClick={() => { setStep("idle"); setPassword(""); setError(null); }}
                    className="h-11 rounded-xl bg-white/[0.06] px-4 text-sm text-white/70 hover:bg-white/[0.08] transition"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setStep("disable")}
                className="mt-4 rounded-2xl border border-white/10 px-4 py-2 text-sm text-white/70 hover:bg-white/5"
              >
                Disable 2FA
              </button>
            )}
          </div>
        ) : step === "setup" || step === "verify" ? (
          <div className="mt-4 space-y-4">
            {qrDataUrl && (
              <div>
                <div className="text-xs text-white/55">Scan with your authenticator app</div>
                <img src={qrDataUrl} alt="QR code" className="mt-2 h-40 w-40 rounded-2xl bg-white p-2" />
                {secret && (
                  <div className="mt-2 text-[11px] font-mono text-white/50 break-all">{secret}</div>
                )}
              </div>
            )}
            <div>
              <span className="text-xs text-white/55">Enter the 6-digit code</span>
              <input
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                placeholder="000000"
                className="mt-1 h-11 w-full max-w-[140px] rounded-xl bg-white/[0.06] px-4 text-sm text-white font-mono"
                maxLength={6}
              />
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={verify2FA}
                disabled={busy || code.length !== 6}
                className="h-11 rounded-2xl bg-white px-4 text-sm font-semibold text-black hover:bg-white/90 disabled:opacity-60"
              >
                Enable 2FA
              </button>
              <button
                type="button"
                onClick={() => { setStep("idle"); setCode(""); setQrDataUrl(null); setSecret(null); setError(null); }}
                className="h-11 rounded-xl bg-white/[0.06] px-4 text-sm text-white/70 hover:bg-white/[0.08] transition"
              >
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={start2FASetup}
            disabled={busy}
            className="mt-4 rounded-xl bg-white/[0.05] px-4 py-2 text-sm text-white/75 hover:bg-white/[0.08] disabled:opacity-60"
          >
            Enable 2FA
          </button>
        )}
      </div>

      {message && (
        <div className="rounded-xl bg-emerald-500/15 px-4 py-3 text-sm text-emerald-100">
          {message}
        </div>
      )}
      {error && (
        <div className="rounded-xl bg-red-500/15 px-4 py-3 text-sm text-red-200">
          {error}
        </div>
      )}
    </div>
  );
}
