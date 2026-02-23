"use client";

import { useState } from "react";

type Props = {
  stripeEnabled?: boolean;
  paypalEnabled?: boolean;
};

export function CheckoutButtons({ stripeEnabled = true, paypalEnabled = false }: Props) {
  const [busy, setBusy] = useState<null | "starter" | "pro" | "starter-paypal" | "pro-paypal">(null);
  const [error, setError] = useState<string | null>(null);

  async function startStripe(plan: "starter" | "pro") {
    setBusy(plan);
    setError(null);
    try {
      const res = await fetch("/api/stripe/checkout", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ plan }),
      });
      const data = (await res.json().catch(() => null)) as
        | { url?: string; error?: string }
        | null;
      if (!res.ok) throw new Error(data?.error || "Checkout failed.");
      if (!data?.url) throw new Error("Missing checkout URL.");
      window.location.href = data.url;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Checkout failed.");
      setBusy(null);
    }
  }

  async function startPayPal(plan: "starter" | "pro") {
    const key = `${plan}-paypal` as const;
    setBusy(key);
    setError(null);
    try {
      const res = await fetch("/api/paypal/checkout", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ plan }),
      });
      const data = (await res.json().catch(() => null)) as
        | { url?: string; error?: string }
        | null;
      if (!res.ok) throw new Error(data?.error || "Checkout failed.");
      if (!data?.url) throw new Error("Missing checkout URL.");
      window.location.href = data.url;
    } catch (e) {
      setError(e instanceof Error ? e.message : "PayPal checkout failed.");
      setBusy(null);
    }
  }

  const hasPaymentMethod = stripeEnabled || paypalEnabled;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {stripeEnabled && (
          <>
            <button
              disabled={!!busy}
              onClick={() => startStripe("starter")}
              className="inline-flex h-11 items-center justify-center rounded-xl bg-[#6C3BFF] px-5 text-sm font-semibold text-white transition hover:bg-[#8A63FF] disabled:opacity-70 shadow-lg shadow-[#6C3BFF]/20"
            >
              {busy === "starter" ? "Starting..." : "Subscribe Starter (Stripe)"}
            </button>
            <button
              disabled={!!busy}
              onClick={() => startStripe("pro")}
              className="inline-flex h-11 items-center justify-center rounded-xl bg-white/[0.06] px-5 text-sm font-semibold text-white/80 transition hover:bg-white/[0.1] hover:text-white disabled:opacity-70"
            >
              {busy === "pro" ? "Starting..." : "Subscribe Pro (Stripe)"}
            </button>
          </>
        )}
        {paypalEnabled && (
          <>
            <button
              disabled={!!busy}
              onClick={() => startPayPal("starter")}
              className="inline-flex h-11 items-center justify-center rounded-xl bg-[#0070ba] px-5 text-sm font-semibold text-white transition hover:bg-[#005ea6] disabled:opacity-70"
            >
              {busy === "starter-paypal" ? "Starting..." : "Subscribe Starter (PayPal)"}
            </button>
            <button
              disabled={!!busy}
              onClick={() => startPayPal("pro")}
              className="inline-flex h-11 items-center justify-center rounded-xl bg-[#00457c] px-5 text-sm font-semibold text-white/80 transition hover:bg-[#003d6b] disabled:opacity-70"
            >
              {busy === "pro-paypal" ? "Starting..." : "Subscribe Pro (PayPal)"}
            </button>
          </>
        )}
      </div>
      {!hasPaymentMethod && (
        <div className="text-sm text-white/50">No payment methods configured. Contact admin.</div>
      )}
      {error ? (
        <div className="rounded-xl bg-red-500/15 px-4 py-3 text-xs text-red-200">
          {error}
        </div>
      ) : null}
    </div>
  );
}

