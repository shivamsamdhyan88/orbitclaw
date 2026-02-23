"use client";

import { useEffect, useState } from "react";

type PaymentMethodId = "stripe" | "paypal";

type PaymentMethod = {
  id: PaymentMethodId;
  method: string;
  name: string;
  min: string;
  max: string;
  newUsersAllowed: boolean;
  visible: boolean;
};

export default function AdminSettingsPaymentPage() {
  const [methods, setMethods] = useState<PaymentMethod[]>([]);
  const [editModal, setEditModal] = useState<PaymentMethodId | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Stripe form state (for modal)
  const [stripeEnabled, setStripeEnabled] = useState(false);
  const [stripePublishableKey, setStripePublishableKey] = useState("");
  const [stripeSecretKey, setStripeSecretKey] = useState("");

  // PayPal form state (for modal)
  const [paypalEnabled, setPaypalEnabled] = useState(false);
  const [paypalClientId, setPaypalClientId] = useState("");
  const [paypalClientSecret, setPaypalClientSecret] = useState("");
  const [paypalApiUsername, setPaypalApiUsername] = useState("");
  const [paypalApiPassword, setPaypalApiPassword] = useState("");
  const [paypalApiSignature, setPaypalApiSignature] = useState("");
  const [paypalRestEnabled, setPaypalRestEnabled] = useState(false);
  const [paypalMethodName, setPaypalMethodName] = useState("PayPal");
  const [paypalApiPasswordSet, setPaypalApiPasswordSet] = useState(false);
  const [paypalApiSignatureSet, setPaypalApiSignatureSet] = useState(false);

  const [submitting, setSubmitting] = useState(false);

  async function loadSettings() {
    const res = await fetch("/api/admin/settings", { cache: "no-store" });
    if (!res.ok) return;
    const data = (await res.json().catch(() => null)) as Record<string, unknown> | null;
    if (!data) return;
    setStripeEnabled(!!data.stripeEnabled);
    setStripePublishableKey((data.stripePublishableKey as string) ?? "");
    setPaypalEnabled(!!data.paypalEnabled);
    setPaypalClientId((data.paypalClientId as string) ?? "");
    setPaypalApiUsername((data.paypalApiUsername as string) ?? "");
    setPaypalRestEnabled(!!data.paypalClientId);
    setPaypalApiPasswordSet(!!(data.paypalApiPasswordSet as boolean));
    setPaypalApiSignatureSet(!!(data.paypalApiSignatureSet as boolean));
    setMethods([
      {
        id: "stripe",
        method: "Stripe",
        name: "Stripe",
        min: "0.50",
        max: "∞",
        newUsersAllowed: true,
        visible: !!data.stripeEnabled,
      },
      {
        id: "paypal",
        method: "PayPal Express Checkout",
        name: "PayPal",
        min: "1.00",
        max: "∞",
        newUsersAllowed: false,
        visible: !!data.paypalEnabled,
      },
    ]);
  }

  useEffect(() => {
    loadSettings();
  }, []);

  useEffect(() => {
    if (!editModal) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeEdit();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [editModal]);

  function openEdit(id: PaymentMethodId) {
    setEditModal(id);
    setError(null);
    setMessage(null);
  }

  function closeEdit() {
    setEditModal(null);
    setError(null);
  }

  async function onSaveStripe(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setMessage(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          stripeEnabled,
          stripePublishableKey: stripePublishableKey || null,
          stripeSecretKeyEnc: stripeSecretKey ? btoa(stripeSecretKey) : undefined,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        throw new Error(json.error || res.statusText || "Failed to save");
      }
      setMessage("Stripe settings saved.");
      setStripeSecretKey("");
      setMethods((m) => m.map((x) => (x.id === "stripe" ? { ...x, visible: stripeEnabled } : x)));
      setTimeout(() => {
        closeEdit();
        setMessage(null);
      }, 1500);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save.");
    } finally {
      setSubmitting(false);
    }
  }

  async function onSavePayPal(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setMessage(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          paypalEnabled,
          paypalClientId: paypalRestEnabled ? (paypalClientId || null) : null,
          paypalClientSecretEnc: paypalRestEnabled && paypalClientSecret ? btoa(paypalClientSecret) : undefined,
          paypalApiUsername: paypalApiUsername || null,
          paypalApiPasswordEnc: paypalApiPassword ? btoa(paypalApiPassword) : undefined,
          paypalApiSignatureEnc: paypalApiSignature ? btoa(paypalApiSignature) : undefined,
          paypalPlanIdStarter: null,
          paypalPlanIdPro: null,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        throw new Error(json.error || res.statusText || "Failed to save");
      }
      setMessage("PayPal settings saved.");
      setPaypalClientSecret("");
      setPaypalApiPassword("");
      setPaypalApiSignature("");
      setMethods((m) => m.map((x) => (x.id === "paypal" ? { ...x, visible: paypalEnabled, name: paypalMethodName } : x)));
      setTimeout(() => {
        closeEdit();
        setMessage(null);
      }, 1500);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-sm font-semibold text-white/90">Payments</div>
          <div className="mt-1 text-xs text-white/55">
            Configure payment methods. Click Edit to configure each method.
          </div>
        </div>
        <button
          type="button"
          disabled
          className="admin-btn disabled:cursor-not-allowed"
          title="Add method coming soon"
        >
          Add method
        </button>
      </div>

      <div className="admin-table-wrap overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr>
                <th className="px-4 py-3 font-medium text-white/90">Method</th>
                <th className="px-4 py-3 font-medium text-white/90">Name</th>
                <th className="px-4 py-3 font-medium text-white/90">Min</th>
                <th className="px-4 py-3 font-medium text-white/90">Max</th>
                <th className="px-4 py-3 font-medium text-white/90">New users</th>
                <th className="px-4 py-3 font-medium text-white/90">Visibility</th>
                <th className="px-4 py-3 font-medium text-white/90">Edit</th>
              </tr>
            </thead>
            <tbody>
              {methods.map((m) => (
                <tr key={m.id} className="last:border-b-0">
                  <td className="px-4 py-3 text-white/90">{m.method}</td>
                  <td className="px-4 py-3 text-white/80">{m.name}</td>
                  <td className="px-4 py-3 text-white/70">{m.min}</td>
                  <td className="px-4 py-3 text-white/70">{m.max}</td>
                  <td className="px-4 py-3 text-white/70">{m.newUsersAllowed ? "Allowed" : "Not allowed"}</td>
                  <td className="px-4 py-3">
                    <span className={`inline-block h-5 w-9 rounded-full transition-colors ${m.visible ? "bg-blue-500" : "bg-white/20"}`} />
                  </td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => openEdit(m.id)}
                      className="admin-btn"
                    >
                      Edit
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Stripe Edit Modal */}
      {editModal === "stripe" && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm" onClick={closeEdit}>
          <div className="admin-card max-h-[90vh] w-full max-w-lg overflow-y-auto p-6 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <div className="text-sm font-semibold mb-4" style={{ color: "var(--admin-text)" }}>Stripe (ID: settings)</div>
            <form onSubmit={onSaveStripe} className="space-y-4">
              <label className="flex items-center gap-3 cursor-pointer">
                <input type="checkbox" checked={stripeEnabled} onChange={(e) => setStripeEnabled(e.target.checked)} className="rounded border-gray-400" />
                <span className="text-xs" style={{ color: "var(--admin-text-muted)" }}>Stripe enabled</span>
              </label>
              <label className="block">
                <div className="text-xs font-medium mb-2" style={{ color: "var(--admin-text-muted)" }}>Publishable key</div>
                <input value={stripePublishableKey} onChange={(e) => setStripePublishableKey(e.target.value)} placeholder="pk_live_..." className="admin-input w-full px-4 py-2.5 text-sm" />
              </label>
              <label className="block">
                <div className="text-xs font-medium mb-2" style={{ color: "var(--admin-text-muted)" }}>Secret key (leave blank to keep existing)</div>
                <input type="password" value={stripeSecretKey} onChange={(e) => setStripeSecretKey(e.target.value)} placeholder="sk_live_..." className="admin-input w-full px-4 py-2.5 text-sm" />
              </label>
              {error && <div className="rounded border border-red-500/20 bg-red-500/10 px-4 py-3 text-xs text-red-200">{error}</div>}
              {message && <div className="rounded border border-emerald-500/20 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-100">{message}</div>}
              <div className="flex gap-3 pt-2">
                <button type="submit" disabled={submitting} className="admin-btn-primary px-5 py-2.5">
                  {submitting ? "Saving..." : "Save changes"}
                </button>
                <button type="button" onClick={closeEdit} className="admin-btn px-5 py-2.5">
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* PayPal Edit Modal */}
      {editModal === "paypal" && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm" onClick={closeEdit}>
          <div className="admin-card max-h-[90vh] w-full max-w-lg overflow-y-auto p-6 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <div className="text-sm font-semibold mb-4" style={{ color: "var(--admin-text)" }}>PayPal Express Checkout</div>
            <form onSubmit={onSavePayPal} className="space-y-4">
              <label className="block">
                <div className="text-xs font-medium mb-2" style={{ color: "var(--admin-text-muted)" }}>Method name</div>
                <input value={paypalMethodName} onChange={(e) => setPaypalMethodName(e.target.value)} placeholder="PayPal" className="admin-input w-full px-4 py-2.5 text-sm" />
              </label>
              <div className="text-[11px] space-y-1 pt-2" style={{ color: "var(--admin-text-muted)" }}>
                <p>1. Login to your PayPal account.</p>
                <p>2. Get your API Credentials from Profile → API credentials.</p>
                <p>3. Enter your PayPal Classic API details below.</p>
              </div>
              <div className="space-y-3 pt-2">
                <label className="flex items-center gap-3 cursor-pointer">
                  <input type="checkbox" checked={paypalEnabled} onChange={(e) => setPaypalEnabled(e.target.checked)} className="rounded border-gray-400" />
                  <span className="text-xs" style={{ color: "var(--admin-text-muted)" }}>PayPal enabled</span>
                </label>
                <label className="block">
                  <div className="text-xs font-medium mb-2" style={{ color: "var(--admin-text-muted)" }}>API Username</div>
                  <input value={paypalApiUsername} onChange={(e) => setPaypalApiUsername(e.target.value)} placeholder="API Username" className="admin-input w-full px-4 py-2.5 text-sm" />
                </label>
                <label className="block">
                  <div className="text-xs font-medium mb-2" style={{ color: "var(--admin-text-muted)" }}>API Password (saved — leave blank to keep, or enter new to update)</div>
                  <input type="password" value={paypalApiPassword} onChange={(e) => setPaypalApiPassword(e.target.value)} placeholder={paypalApiPasswordSet ? "••••••••" : "API Password"} className="admin-input w-full px-4 py-2.5 text-sm" />
                </label>
                <label className="block">
                  <div className="text-xs font-medium mb-2" style={{ color: "var(--admin-text-muted)" }}>API Signature (saved — leave blank to keep, or enter new to update)</div>
                  <input type="password" value={paypalApiSignature} onChange={(e) => setPaypalApiSignature(e.target.value)} placeholder={paypalApiSignatureSet ? "••••••••" : "API Signature"} className="admin-input w-full px-4 py-2.5 text-sm" />
                </label>
                <label className="flex items-center gap-3 cursor-pointer">
                  <input type="checkbox" checked={paypalRestEnabled} onChange={(e) => setPaypalRestEnabled(e.target.checked)} className="rounded border-gray-400" />
                  <span className="text-xs" style={{ color: "var(--admin-text-muted)" }}>Enable REST API (add later for subscriptions)</span>
                </label>
                {paypalRestEnabled && (
                  <>
                    <label className="block">
                      <div className="text-xs font-medium mb-2" style={{ color: "var(--admin-text-muted)" }}>Client ID</div>
                      <input value={paypalClientId} onChange={(e) => setPaypalClientId(e.target.value)} placeholder="PayPal Client ID" className="admin-input w-full px-4 py-2.5 text-sm" />
                    </label>
                    <label className="block">
                      <div className="text-xs font-medium mb-2" style={{ color: "var(--admin-text-muted)" }}>Client secret (leave blank to keep existing)</div>
                      <input type="password" value={paypalClientSecret} onChange={(e) => setPaypalClientSecret(e.target.value)} placeholder="PayPal Client Secret" className="admin-input w-full px-4 py-2.5 text-sm" />
                    </label>
                  </>
                )}
              </div>
              {error && <div className="rounded border border-red-500/20 bg-red-500/10 px-4 py-3 text-xs text-red-200">{error}</div>}
              {message && <div className="rounded border border-emerald-500/20 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-100">{message}</div>}
              <div className="flex gap-3 pt-2">
                <button type="submit" disabled={submitting} className="admin-btn-primary px-5 py-2.5">
                  {submitting ? "Saving..." : "Save changes"}
                </button>
                <button type="button" onClick={closeEdit} className="admin-btn px-5 py-2.5">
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
