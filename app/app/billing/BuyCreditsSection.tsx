"use client";

import { useState } from "react";

type Pack = { id: string; priceCents: number; credits: number; isPopular: boolean };

export function BuyCreditsSection({
  creditPacks,
  stripeEnabled,
  paypalEnabled,
}: {
  creditPacks: Pack[];
  stripeEnabled?: boolean;
  paypalEnabled?: boolean;
}) {
  const [selectedPack, setSelectedPack] = useState<Pack | null>(null);
  const [promoCode, setPromoCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const hasPaymentMethod = stripeEnabled || paypalEnabled;

  async function handlePurchase() {
    if (!selectedPack || !hasPaymentMethod) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/stripe/checkout-credits", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          packId: selectedPack.id,
          priceCents: selectedPack.priceCents,
          credits: selectedPack.credits,
          promoCode: promoCode || undefined,
        }),
      });
      const data = (await res.json().catch(() => null)) as { url?: string; error?: string } | null;
      if (!res.ok) throw new Error(data?.error || "Checkout failed.");
      if (!data?.url) throw new Error("Missing checkout URL.");
      window.location.href = data.url;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Checkout failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div id="buy-credits" className="space-y-4">
      <div className="text-sm font-semibold text-[#EAEAEA]/90">Buy Credits</div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {creditPacks.map((pack) => (
          <button
            key={pack.id}
            type="button"
            onClick={() => setSelectedPack(pack)}
            className={`relative rounded-2xl oc-card-outline p-5 text-left transition ${
              selectedPack?.id === pack.id
                ? "ring-2 ring-[#1e1e1e] border-[#1e1e1e] bg-[#f3f4f6]"
                : "bg-transparent hover:bg-[#f8fafc]"
            }`}
          >
            {pack.isPopular && (
              <div className="absolute -top-2.5 left-4 rounded bg-white/10 px-2 py-0.5 text-[10px] font-medium text-[#EAEAEA]/80">
                POPULAR
              </div>
            )}
            <div className="text-2xl font-bold text-[#EAEAEA]">
              ${(pack.priceCents / 100).toFixed(0)}
            </div>
            <div className="mt-1 text-sm text-[#EAEAEA]/55">
              {pack.credits.toLocaleString()} credits
            </div>
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="flex flex-1 min-w-[200px] items-center gap-2 rounded-xl oc-card-outline bg-transparent px-4 py-2.5">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="h-5 w-5 text-[#EAEAEA]/50">
            <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />
            <path d="m3.3 7 8.7 5 8.7-5M12 22V12" />
          </svg>
          <input
            type="text"
            value={promoCode}
            onChange={(e) => setPromoCode(e.target.value)}
            placeholder="Promo code"
            className="flex-1 bg-transparent text-sm text-[#EAEAEA] placeholder:text-[#EAEAEA]/40 outline-none"
          />
        </div>
        <button
          type="button"
          className="rounded-xl bg-white/10 px-4 py-2.5 text-sm font-medium text-[#EAEAEA] hover:bg-white/15 transition"
        >
          Apply
        </button>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <button
          type="button"
          onClick={handlePurchase}
          disabled={!selectedPack || !hasPaymentMethod || busy}
          className="inline-flex items-center justify-center rounded-xl bg-[#1e1e1e] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#333333] disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {busy ? "Processing..." : selectedPack ? `Select ${(selectedPack.priceCents / 100).toFixed(0)} pack` : "Select a credit pack"}
        </button>
        {!hasPaymentMethod && (
          <span className="text-xs text-[#EAEAEA]/50">No payment methods configured. Contact admin.</span>
        )}
      </div>

      {error && (
        <div className="rounded-xl bg-red-500/15 px-4 py-3 text-sm text-red-200">
          {error}
        </div>
      )}

      <p className="text-xs text-[#EAEAEA]/45">
        Credits are used for AI requests. 1 credit = $0.001 (1 USD = 1,000 credits).
      </p>
    </div>
  );
}
