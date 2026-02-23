"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import Link from "next/link";

export default function PayPalReturnPage() {
  const searchParams = useSearchParams();
  const pending = searchParams.get("pending");
  const token = searchParams.get("token");
  const PayerID = searchParams.get("PayerID");
  const [status, setStatus] = useState<"loading" | "success" | "error">("loading");
  const [message, setMessage] = useState("");
  const [deploymentId, setDeploymentId] = useState<string | null>(null);

  useEffect(() => {
    if (!pending || !token) {
      setStatus("error");
      setMessage("Invalid return from PayPal. Missing parameters.");
      return;
    }
    const capture = async () => {
      const res = await fetch("/api/paypal/capture-deployment", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          pendingDeploymentId: pending,
          token,
          payerId: PayerID,
        }),
      });
      const data = (await res.json().catch(() => null)) as {
        error?: string;
        deploymentId?: string;
      } | null;
      if (!res.ok) {
        setStatus("error");
        setMessage(data?.error || "Payment capture failed.");
        return;
      }
      setDeploymentId(data?.deploymentId ?? null);
      setStatus("success");
    };
    capture();
  }, [pending, token, PayerID]);

  if (status === "loading") {
    return (
      <div className="space-y-6">
        <div className="rounded-[28px] border border-white/10 bg-white/[0.04] p-6 backdrop-blur">
          <div className="text-lg font-semibold tracking-tight text-white/90">
            Processing your PayPal payment...
          </div>
          <div className="mt-1 text-sm text-white/55">
            Please wait while we confirm your payment and start your deployment.
          </div>
        </div>
      </div>
    );
  }

  if (status === "error") {
    return (
      <div className="space-y-6">
        <div className="rounded-[28px] border border-red-500/20 bg-red-500/10 p-6 backdrop-blur">
          <div className="text-lg font-semibold tracking-tight text-red-200">
            Payment failed
          </div>
          <div className="mt-1 text-sm text-red-200/80">{message}</div>
        </div>
        <div className="flex gap-3">
          <Link
            href="/deploy/payment"
            className="inline-flex h-11 items-center justify-center rounded-2xl bg-white px-5 text-sm font-semibold text-black transition hover:bg-white/95"
          >
            Try again
          </Link>
          <Link
            href="/app"
            className="inline-flex h-11 items-center justify-center rounded-2xl border border-white/10 bg-white/5 px-5 text-sm font-semibold text-white/80 transition hover:bg-white/10 hover:text-white"
          >
            Dashboard
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="rounded-[28px] border border-white/10 bg-white/[0.04] p-6 backdrop-blur">
        <div className="text-lg font-semibold tracking-tight text-white/90">
          Payment received
        </div>
        <div className="mt-1 text-sm text-white/55">
          Your deployment is being processed. This may take a minute...
        </div>
      </div>
      <div className="flex flex-wrap gap-3">
        {deploymentId && (
          <Link
            href={`/deploy/${encodeURIComponent(deploymentId)}`}
            className="inline-flex h-11 items-center justify-center rounded-2xl bg-white px-5 text-sm font-semibold text-black transition hover:bg-white/95"
          >
            View deployment
          </Link>
        )}
        <Link
          href="/app"
          className="inline-flex h-11 items-center justify-center rounded-2xl border border-white/10 bg-white/5 px-5 text-sm font-semibold text-white/80 transition hover:bg-white/10 hover:text-white"
        >
          Dashboard
        </Link>
      </div>
    </div>
  );
}
