"use client";

import { useEffect, useState } from "react";

type ModuleId = "affiliate" | "google" | "ratelimit" | "adminurl";

type Module = {
  id: ModuleId;
  title: string;
  description: string;
  enabled: boolean;
};

export default function AdminSettingsModulesPage() {
  const [affiliateEnabled, setAffiliateEnabled] = useState(false);
  const [affiliateCommissionPercent, setAffiliateCommissionPercent] = useState(100);
  const [googleSignInEnabled, setGoogleSignInEnabled] = useState(false);
  const [loginRateLimitEnabled, setLoginRateLimitEnabled] = useState(false);
  const [loginMaxAttempts, setLoginMaxAttempts] = useState(5);
  const [loginWindowMinutes, setLoginWindowMinutes] = useState(15);
  const [adminBasePath, setAdminBasePath] = useState("");
  const [expanded, setExpanded] = useState<ModuleId | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const modules: Module[] = [
    { id: "affiliate", title: "Affiliate system", description: "Allow users to earn commissions via referrals.", enabled: affiliateEnabled },
    { id: "google", title: "Google sign-in", description: "Allow users to sign in with Google OAuth.", enabled: googleSignInEnabled },
    { id: "ratelimit", title: "Limit loginizer", description: "Rate limit admin login attempts to prevent brute force.", enabled: loginRateLimitEnabled },
    { id: "adminurl", title: "Admin URL changer", description: "Custom path for admin panel (e.g. cpanel). Leave empty for /admin.", enabled: true },
  ];

  const activeModules = modules.filter((m) => m.enabled);
  const otherModules = modules.filter((m) => !m.enabled);

  useEffect(() => {
    (async () => {
      const res = await fetch("/api/admin/settings", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json().catch(() => null)) as Record<string, unknown> | null;
      if (!data) return;
      setAffiliateEnabled(!!data.affiliateEnabled);
      setAffiliateCommissionPercent(Number(data.affiliateCommissionPercent) ?? 100);
      setGoogleSignInEnabled(!!data.googleSignInEnabled);
      setLoginRateLimitEnabled(!!data.loginRateLimitEnabled);
      setLoginMaxAttempts(Number(data.loginMaxAttempts) ?? 5);
      setLoginWindowMinutes(Number(data.loginWindowMinutes) ?? 15);
      setAdminBasePath((data.adminBasePath as string) ?? "");
    })();
  }, []);

  async function onSave(e?: React.FormEvent) {
    e?.preventDefault();
    setMessage(null);
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          affiliateEnabled,
          affiliateCommissionPercent,
          googleSignInEnabled,
          loginRateLimitEnabled,
          loginMaxAttempts,
          loginWindowMinutes,
          adminBasePath: adminBasePath.trim() || null,
        }),
      });
      if (!res.ok) throw new Error("Failed to save");
      setMessage("Module settings saved.");
    } catch {
      setError("Failed to save.");
    } finally {
      setSubmitting(false);
    }
  }

  function toggleModule(id: ModuleId) {
    if (id === "affiliate") setAffiliateEnabled((v) => !v);
    else if (id === "google") setGoogleSignInEnabled((v) => !v);
    else if (id === "ratelimit") setLoginRateLimitEnabled((v) => !v);
    setExpanded(null);
  }

  return (
    <div className="space-y-6">
      <div className="admin-card p-6">
        <div className="text-sm font-semibold">Modules</div>
        <div className="mt-1 text-xs text-white/55">
          Enable or disable platform modules.
        </div>
      </div>

      <form className="space-y-6" onSubmit={onSave}>
        <div className="admin-card overflow-hidden p-0">
          {activeModules.length > 0 && (
            <>
              <div className="admin-section-header px-4 py-3 text-sm font-semibold">
                Active
              </div>
              {activeModules.map((m, i) => (
                <div key={m.id}>
                  <div className="flex items-center justify-between gap-4 px-4 py-3">
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-medium text-white/90">{m.title}</div>
                      <div className="mt-0.5 text-xs text-[#878ea0]">{m.description}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setExpanded(expanded === m.id ? null : m.id)}
                      className="admin-btn shrink-0"
                    >
                      Edit
                    </button>
                  </div>
                  {expanded === m.id && (
                    <div className="admin-expanded-section border-t px-4 py-3 space-y-3">
                      {m.id !== "adminurl" && (
                        <button
                          type="button"
                          onClick={() => { toggleModule(m.id); setExpanded(null); }}
                          className="text-xs text-red-400 hover:text-red-300"
                        >
                          Disable
                        </button>
                      )}
                      {m.id === "affiliate" && (
                        <label className="block">
                          <div className="text-xs font-medium text-[#878ea0] mb-1">Commission % (0-100)</div>
                          <input
                            type="number"
                            min={0}
                            max={100}
                            value={affiliateCommissionPercent}
                            onChange={(e) => setAffiliateCommissionPercent(Math.min(100, Math.max(0, parseInt(e.target.value, 10) || 0)))}
                            className="admin-input w-24"
                          />
                        </label>
                      )}
                      {m.id === "ratelimit" && (
                        <div className="flex flex-wrap gap-4">
                          <label className="block">
                            <div className="text-xs font-medium text-[#878ea0] mb-1">Max attempts</div>
                            <input
                              type="number"
                              min={3}
                              max={20}
                              value={loginMaxAttempts}
                              onChange={(e) => setLoginMaxAttempts(Math.min(20, Math.max(3, parseInt(e.target.value, 10) || 3)))}
                              className="admin-input w-20"
                            />
                          </label>
                          <label className="block">
                            <div className="text-xs font-medium text-[#878ea0] mb-1">Window (minutes)</div>
                            <input
                              type="number"
                              min={5}
                              max={60}
                              value={loginWindowMinutes}
                              onChange={(e) => setLoginWindowMinutes(Math.min(60, Math.max(5, parseInt(e.target.value, 10) || 5)))}
                              className="admin-input w-20"
                            />
                          </label>
                        </div>
                      )}
                      {m.id === "adminurl" && (
                        <label className="block">
                          <div className="text-xs font-medium text-[#878ea0] mb-1">Admin path</div>
                          <input
                            type="text"
                            value={adminBasePath}
                            onChange={(e) => setAdminBasePath(e.target.value.replace(/[^a-z0-9-_]/gi, ""))}
                            placeholder="admin"
                            className="admin-input w-48"
                          />
                          <span className="ml-2 text-xs text-white/55">
                            {adminBasePath ? `→ /${adminBasePath}/login` : "→ /admin/login"}
                          </span>
                        </label>
                      )}
                    </div>
                  )}
                  {i < activeModules.length - 1 && <div className="border-b border-[var(--admin-separator)]" />}
                </div>
              ))}
            </>
          )}

          {otherModules.length > 0 && (
            <>
              <div className={`admin-section-header px-4 py-3 text-sm font-semibold ${activeModules.length > 0 ? "admin-section-header-top" : ""}`}>
                Other
              </div>
              {otherModules.map((m, i) => (
                <div key={m.id}>
                  <div className="flex items-center justify-between gap-4 px-4 py-3">
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-medium text-white/90">{m.title}</div>
                      <div className="mt-0.5 text-xs text-[#878ea0]">{m.description}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleModule(m.id)}
                      className="admin-btn shrink-0"
                    >
                      Activate
                    </button>
                  </div>
                  {i < otherModules.length - 1 && <div className="border-b border-[var(--admin-separator)]" />}
                </div>
              ))}
            </>
          )}
        </div>

        {message && <div className="rounded border border-emerald-500/20 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-100">{message}</div>}
        {error && <div className="rounded border border-red-500/20 bg-red-500/10 px-4 py-3 text-xs text-red-200">{error}</div>}

        <button type="submit" disabled={submitting} className="admin-btn-primary h-11 px-6">
          {submitting ? "Saving..." : "Save changes"}
        </button>
      </form>
    </div>
  );
}
