"use client";

import { useState } from "react";

type UserOption = { id: number; email: string | null };

const PAYMENT_METHODS = [
  { id: "manual", label: "Manual" },
  { id: "stripe", label: "Stripe" },
  { id: "paypal", label: "PayPal" },
  { id: "bank", label: "Bank transfer" },
  { id: "other", label: "Other" },
];

export function BillingClient({ users }: { users: UserOption[] }) {
  const [showModal, setShowModal] = useState(false);
  const [userEmail, setUserEmail] = useState("");
  const [amountUsd, setAmountUsd] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("manual");
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function openModal() {
    setShowModal(true);
    setUserEmail("");
    setAmountUsd("");
    setPaymentMethod("manual");
    setMessage(null);
    setError(null);
  }

  function closeModal() {
    setShowModal(false);
  }

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setMessage(null);
    const email = userEmail.trim();
    const amount = parseFloat(amountUsd) || 0;
    if (!email) {
      setError("Select or enter user email");
      return;
    }
    if (amount <= 0) {
      setError("Enter amount greater than 0");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/admin/billing/add-payment", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          userEmail: email,
          amountUsd: amount,
          paymentMethod,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string; message?: string };
      if (!res.ok) {
        throw new Error(data.error || "Failed to add payment");
      }
      setMessage(data.message || "Added successfully.");
      setTimeout(() => {
        closeModal();
        window.location.reload();
      }, 1200);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={openModal}
        className="admin-btn-primary px-4 py-2 text-sm font-medium"
      >
        Add payment
      </button>

      {showModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
          onClick={closeModal}
        >
          <div
            className="admin-card max-h-[90vh] w-full max-w-md overflow-y-auto p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="text-sm font-semibold text-white/90 mb-4">Add payment to user</div>
            <form onSubmit={handleAdd} className="space-y-4">
              <label className="block">
                <span className="text-xs font-medium text-white/75">User email</span>
                <div className="mt-1 flex gap-2">
                  <select
                    value=""
                    onChange={(e) => {
                      const v = e.target.value;
                      if (v) setUserEmail(v);
                    }}
                    className="w-48 shrink-0 rounded border border-white/10 bg-black/30 px-4 py-2.5 text-sm text-white"
                  >
                    <option value="">Select user...</option>
                    {users.map((u) => (
                      <option key={u.id} value={u.email ?? ""}>
                        {u.email ?? `User #${u.id}`}
                      </option>
                    ))}
                  </select>
                  <input
                    type="email"
                    placeholder="Or type email"
                    value={userEmail}
                    onChange={(e) => setUserEmail(e.target.value)}
                    className="flex-1 rounded border border-white/10 bg-black/30 px-4 py-2.5 text-sm text-white placeholder:text-white/40"
                  />
                </div>
              </label>
              <label className="block">
                <span className="text-xs font-medium text-white/75">Amount (USD)</span>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  value={amountUsd}
                  onChange={(e) => setAmountUsd(e.target.value)}
                  placeholder="e.g. 15"
                  className="mt-1 w-full rounded border border-white/10 bg-black/30 px-4 py-2.5 text-sm text-white placeholder:text-white/40"
                />
              </label>
              <label className="block">
                <span className="text-xs font-medium text-white/75">Payment method</span>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="mt-1 w-full rounded border border-white/10 bg-black/30 px-4 py-2.5 text-sm text-white"
                >
                  {PAYMENT_METHODS.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.label}
                    </option>
                  ))}
                </select>
              </label>
              {error && (
                <div className="rounded border border-red-500/20 bg-red-500/10 px-4 py-3 text-xs text-red-200">
                  {error}
                </div>
              )}
              {message && (
                <div className="rounded border border-emerald-500/20 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-100">
                  {message}
                </div>
              )}
              <div className="flex gap-3 pt-2">
                <button
                  type="submit"
                  disabled={submitting}
                  className="admin-btn-primary px-5 py-2.5"
                >
                  {submitting ? "Adding..." : "Add"}
                </button>
                <button type="button" onClick={closeModal} className="admin-btn px-5 py-2.5">
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
