"use client";

import { useEffect, useState } from "react";

type Provider = {
  id: string;
  provider: string;
  modelDefault: string | null;
  balanceUsd: number | null;
  balanceAt: string | null;
  active: boolean;
};

const PROVIDER_OPTIONS = [
  { id: "openai", label: "OpenAI (GPT)", envKey: "OPENAI_API_KEY" },
  { id: "anthropic", label: "Anthropic (Claude)", envKey: "ANTHROPIC_API_KEY" },
  { id: "google", label: "Google (Gemini)", envKey: "GOOGLE_API_KEY" },
];

export default function AdminProvidersPage() {
  const [providers, setProviders] = useState<Provider[]>([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedProvider, setSelectedProvider] = useState("");
  const [apiKey, setApiKey] = useState("");
  const [modelDefault, setModelDefault] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function loadProviders() {
    const res = await fetch("/api/admin/providers", { cache: "no-store" });
    if (!res.ok) return;
    const data = (await res.json().catch(() => null)) as { providers?: Provider[] } | null;
    if (data?.providers) setProviders(data.providers);
  }

  useEffect(() => {
    loadProviders();
  }, []);

  function openAddModal() {
    setShowAddModal(true);
    setSelectedProvider("");
    setApiKey("");
    setModelDefault("");
    setError(null);
  }

  function closeAddModal() {
    setShowAddModal(false);
  }

  async function handleAddProvider(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedProvider) {
      setError("Select a provider");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/providers", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          provider: selectedProvider,
          apiKeyEnc: apiKey ? btoa(apiKey) : undefined,
          modelDefault: modelDefault || undefined,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(json.error || "Failed to save");
      setMessage("Provider added.");
      loadProviders();
      closeAddModal();
      setTimeout(() => setMessage(null), 2000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save");
    } finally {
      setSubmitting(false);
    }
  }

  async function refreshBalance(id: string) {
    try {
      const res = await fetch(`/api/admin/providers/${id}/balance`, { method: "POST" });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string; balanceUsd?: number | null };
      if (res.ok) {
        loadProviders();
        if (data.error) setMessage(data.error);
        else if (data.balanceUsd != null) setMessage(`Balance: $${data.balanceUsd.toFixed(2)}`);
        else setMessage("Refreshed.");
      } else {
        setMessage("Refresh failed.");
      }
      setTimeout(() => setMessage(null), data.error || !res.ok ? 8000 : 3000);
    } catch {
      setMessage("Refresh failed.");
      setTimeout(() => setMessage(null), 5000);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-sm font-semibold text-white/90">AI Providers</div>
          <div className="mt-1 text-xs text-white/55">
            Add AI model providers. API keys are stored here instead of .env.local. OpenClaw will use these for deployments.
          </div>
        </div>
        <button
          type="button"
          onClick={openAddModal}
          className="admin-btn-primary"
        >
          Add provider
        </button>
      </div>

      {message && (
        <div
          className={`rounded border px-4 py-3 text-sm ${
            message.startsWith("Refreshed") || message.startsWith("Added")
              ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-100"
              : "border-amber-500/30 bg-amber-500/10 text-amber-100"
          }`}
        >
          {message}
        </div>
      )}

      <div className="admin-table-wrap overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr>
                <th className="px-4 py-3 font-medium text-white/90">Provider</th>
                <th className="px-4 py-3 font-medium text-white/90">Default model</th>
                <th className="px-4 py-3 font-medium text-white/90">Balance</th>
                <th className="px-4 py-3 font-medium text-white/90">Status</th>
                <th className="px-4 py-3 font-medium text-white/90">Actions</th>
              </tr>
            </thead>
            <tbody>
              {providers.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-white/50">
                    No providers configured. Click &quot;Add provider&quot; to add OpenAI, Anthropic, or Google.
                  </td>
                </tr>
              ) : (
                providers.map((p) => (
                  <tr key={p.id} className="last:border-b-0">
                    <td className="px-4 py-3 text-white/90 capitalize">{p.provider}</td>
                    <td className="px-4 py-3 text-white/70">{p.modelDefault || "—"}</td>
                    <td className="px-4 py-3 text-white/70">
                      {p.balanceUsd != null ? (
                        <>${p.balanceUsd.toFixed(2)}</>
                      ) : p.provider === "anthropic" ? (
                        <a
                          href="https://console.anthropic.com/settings/billing"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-amber-400 hover:text-amber-300 hover:underline"
                        >
                          Check Console
                        </a>
                      ) : p.provider === "google" ? (
                        <a
                          href="https://aistudio.google.com/app/billing"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-amber-400 hover:text-amber-300 hover:underline"
                        >
                          Check AI Studio
                        </a>
                      ) : (
                        <span className="text-white/40" title="Click Refresh to fetch">
                          —
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => refreshBalance(p.id)}
                        className="ml-2 text-xs text-[#6C3BFF] hover:underline"
                      >
                        Refresh
                      </button>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-block h-5 w-9 rounded-full transition-colors ${p.active ? "bg-emerald-500/60" : "bg-white/20"}`} />
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-white/50 text-xs">Edit coming soon</span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showAddModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
          onClick={closeAddModal}
        >
          <div
            className="admin-card max-h-[90vh] w-full max-w-lg overflow-y-auto p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="text-sm font-semibold mb-4" style={{ color: "var(--admin-text)" }}>
              Add AI Provider
            </div>
            <form onSubmit={handleAddProvider} className="space-y-4">
              <label className="block">
                <div className="text-xs font-medium mb-2" style={{ color: "var(--admin-text-muted)" }}>
                  Select provider
                </div>
                <select
                  value={selectedProvider}
                  onChange={(e) => setSelectedProvider(e.target.value)}
                  className="admin-input w-full px-4 py-2.5 text-sm"
                >
                  <option value="">Choose...</option>
                  {PROVIDER_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block">
                <div className="text-xs font-medium mb-2" style={{ color: "var(--admin-text-muted)" }}>
                  API Key (from provider dashboard)
                </div>
                <input
                  type="password"
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  placeholder="sk-... or API key"
                  className="admin-input w-full px-4 py-2.5 text-sm"
                />
                <p className="mt-1 text-[11px] text-white/45">
                  Stored securely. Overrides .env.local for this provider.
                </p>
              </label>
              <label className="block">
                <div className="text-xs font-medium mb-2" style={{ color: "var(--admin-text-muted)" }}>
                  Default model (optional)
                </div>
                <input
                  value={modelDefault}
                  onChange={(e) => setModelDefault(e.target.value)}
                  placeholder="e.g. gpt-4.1-mini, claude-3-5-sonnet"
                  className="admin-input w-full px-4 py-2.5 text-sm"
                />
              </label>
              {error && (
                <div className="rounded border border-red-500/20 bg-red-500/10 px-4 py-3 text-xs text-red-200">
                  {error}
                </div>
              )}
              <div className="flex gap-3 pt-2">
                <button type="submit" disabled={submitting} className="admin-btn-primary px-5 py-2.5">
                  {submitting ? "Saving..." : "Add provider"}
                </button>
                <button type="button" onClick={closeAddModal} className="admin-btn px-5 py-2.5">
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
