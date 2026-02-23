"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import Link from "next/link";

type PaymentMethods = {
  stripeEnabled: boolean;
  paypalEnabled: boolean;
};

type PendingInfo = {
  pendingDeploymentId: string;
  amountCents: number;
  planName: string;
};

function DeployPaymentContent() {
  const searchParams = useSearchParams();
  const pendingId = searchParams.get("pending");
  const [methods, setMethods] = useState<PaymentMethods | null>(null);
  const [pending, setPending] = useState<PendingInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<"stripe" | "paypal" | null>(null);

  useEffect(() => {
    if (!pendingId) {
      setError("Missing deployment. Please start from the home page.");
      setLoading(false);
      return;
    }
    const load = async () => {
      try {
        const [methodsRes, statusRes] = await Promise.all([
          fetch("/api/payment-methods", { credentials: "include" }),
          fetch(`/api/deploy/status?pending_deployment_id=${encodeURIComponent(pendingId)}`, { credentials: "include" }),
        ]);
        const methodsData = (await methodsRes.json()) as PaymentMethods;
        const statusData = (await statusRes.json().catch(() => null)) as {
          status?: string;
          deploymentId?: string;
          error?: string;
        } | null;

        if (statusData?.status === "deployed" && statusData.deploymentId) {
          window.location.href = `/deploy/${encodeURIComponent(statusData.deploymentId)}`;
          return;
        }
        if (statusData?.status === "paid" || statusData?.status === "deploying") {
          window.location.href = "/app/deploy/success?pending_deployment_id=" + encodeURIComponent(pendingId);
          return;
        }
        if (statusRes.status === 401) {
          setError("Your session expired. Please sign in again.");
          setLoading(false);
          window.location.href = "/login?callbackUrl=" + encodeURIComponent(window.location.href);
          return;
        }
        if (statusRes.status === 404 || !statusRes.ok) {
          setError("Deployment not found or expired. Please start again.");
          setLoading(false);
          return;
        }

        setMethods(methodsData);

        const pendingRes = await fetch("/api/deploy/pending-info", {
          method: "POST",
          headers: { "content-type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ pendingDeploymentId: pendingId }),
        });
        if (pendingRes.ok) {
          const p = (await pendingRes.json()) as PendingInfo;
          setPending(p);
        }
      } catch {
        setError("Failed to load payment options.");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [pendingId]);

  useEffect(() => {
    if (!methods || !pendingId || loading) return;
    const stripeOnly = methods.stripeEnabled && !methods.paypalEnabled;
    const paypalOnly = methods.paypalEnabled && !methods.stripeEnabled;
    if (stripeOnly) {
      startStripe();
    } else if (paypalOnly) {
      startPayPal();
    }
  }, [methods, pendingId, loading]);

  async function startStripe() {
    if (!pendingId || busy) return;
    setBusy("stripe");
    try {
      const res = await fetch("/api/stripe/checkout-deployment", {
        method: "POST",
        headers: { "content-type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          pendingDeploymentId: pendingId,
          returnBaseUrl: typeof window !== "undefined" ? window.location.origin : undefined,
        }),
      });
      const raw = await res.text();
      let data: { url?: string; error?: string } | null = null;
      try {
        data = raw ? (JSON.parse(raw) as { url?: string; error?: string }) : null;
      } catch {
        // Response was not JSON (e.g. HTML error page)
      }
      if (data?.url) {
        window.location.href = data.url;
      } else {
        const errMsg =
          data?.error ||
          (res.status === 401 ? "Session expired. Please sign in again." : null) ||
          (res.status >= 500 ? `Server error (${res.status}). Check terminal for details.` : null) ||
          "Stripe checkout failed.";
        setError(errMsg);
        setBusy(null);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Stripe checkout failed.");
      setBusy(null);
    }
  }

  async function startPayPal() {
    if (!pendingId || busy) return;
    setBusy("paypal");
    try {
      const res = await fetch("/api/paypal/checkout-deployment", {
        method: "POST",
        headers: { "content-type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ pendingDeploymentId: pendingId }),
      });
      const data = (await res.json().catch(() => null)) as { url?: string; error?: string } | null;
      if (data?.url) {
        window.location.href = data.url;
      } else {
        setError(data?.error || "PayPal checkout failed.");
        setBusy(null);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "PayPal checkout failed.");
      setBusy(null);
    }
  }

  const hasMultiple = methods && methods.stripeEnabled && methods.paypalEnabled;

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0f1419] text-white flex items-center justify-center">
        <div className="text-center">
          <div className="text-lg font-semibold text-white/90">Loading payment options...</div>
          <div className="mt-2 text-sm text-white/55">Please wait</div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-[#0f1419] text-white">
        <div className="mx-auto max-w-md px-5 py-16">
          <div className="rounded-2xl bg-red-500/15 p-6 text-red-200">
            <div className="font-semibold">{error}</div>
          </div>
          <div className="mt-6 flex gap-3">
            <Link
              href="/"
              className="inline-flex h-11 items-center justify-center rounded-2xl bg-[#6C3BFF] px-5 text-sm font-semibold text-white transition hover:bg-[#8A63FF]"
            >
              Back to Home
            </Link>
            <Link
              href="/app"
              className="inline-flex h-11 items-center justify-center rounded-2xl border border-white/10 bg-white/5 px-5 text-sm font-semibold text-white/80 transition hover:bg-white/10"
            >
              Dashboard
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!methods?.stripeEnabled && !methods?.paypalEnabled) {
    return (
      <div className="min-h-screen bg-[#0f1419] text-white">
        <div className="mx-auto max-w-md px-5 py-16">
          <div className="rounded-2xl oc-card-outline bg-transparent p-6">
            <div className="font-semibold text-white/90">No payment methods configured</div>
            <div className="mt-2 text-sm text-white/55">
              Please contact the administrator to enable Stripe or PayPal.
            </div>
          </div>
          <div className="mt-6">
            <Link
              href="/"
              className="inline-flex h-11 items-center justify-center rounded-2xl bg-[#6C3BFF] px-5 text-sm font-semibold text-white transition hover:bg-[#8A63FF]"
            >
              Back to Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (hasMultiple) {
    const amount = pending ? `$${(pending.amountCents / 100).toFixed(2)}` : "";
    return (
      <div className="min-h-screen bg-[#0f1419] text-white">
        <div className="mx-auto max-w-md px-5 py-16">
          <Link href="/" className="text-xs text-white/60 hover:text-white">
            ← Back
          </Link>
          <h1 className="mt-6 text-2xl font-semibold tracking-tight text-white">
            Complete your payment
          </h1>
          {pending && (
            <p className="mt-2 text-sm text-white/60">
              {pending.planName} — {amount}
            </p>
          )}
          <div className="mt-8 space-y-3">
            {methods.stripeEnabled && (
              <button
                type="button"
                onClick={startStripe}
                disabled={!!busy}
                className="flex h-14 w-full items-center justify-center gap-3 rounded-2xl bg-[#635bff] px-4 text-sm font-semibold text-white transition hover:bg-[#7c75ff] disabled:opacity-70"
              >
                {busy === "stripe" ? (
                  "Redirecting..."
                ) : (
                  <>
                    <span className="text-lg">💳</span>
                    Pay with Stripe
                  </>
                )}
              </button>
            )}
            {methods.paypalEnabled && (
              <button
                type="button"
                onClick={startPayPal}
                disabled={!!busy}
                className="flex h-14 w-full items-center justify-center gap-3 rounded-2xl bg-[#0070ba] px-4 text-sm font-semibold text-white transition hover:bg-[#007ee5] disabled:opacity-70"
              >
                {busy === "paypal" ? (
                  "Redirecting..."
                ) : (
                  <>
                    <span className="text-lg">P</span>
                    Pay with PayPal
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0f1419] text-white flex items-center justify-center">
      <div className="text-center">
        <div className="text-lg font-semibold text-white/90">Redirecting to payment...</div>
        <div className="mt-2 text-sm text-white/55">Please wait</div>
      </div>
    </div>
  );
}

export default function DeployPaymentPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#0f1419] text-white flex items-center justify-center">
          <div className="text-center">
            <div className="text-lg font-semibold text-white/90">Loading...</div>
          </div>
        </div>
      }
    >
      <DeployPaymentContent />
    </Suspense>
  );
}
