"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

export function DeploySuccessClient({ sessionId }: { sessionId: string | null }) {
  const [status, setStatus] = useState<string | null>(null);
  const [deploymentId, setDeploymentId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!sessionId) {
      setError("Missing session. Please complete payment from the home page.");
      return;
    }
    const check = async () => {
      const res = await fetch(`/api/deploy/status?session_id=${encodeURIComponent(sessionId)}`);
      if (!res.ok) {
        if (res.status === 404) setError("Deployment not found.");
        return;
      }
      const data = (await res.json()) as { status?: string; deploymentId?: string };
      setStatus(data.status ?? null);
      setDeploymentId(data.deploymentId ?? null);
    };
    check();
    const interval = setInterval(check, 2000);
    return () => clearInterval(interval);
  }, [sessionId]);

  if (error) {
    return (
      <div className="min-h-screen bg-[#0f1419] text-white flex items-center justify-center">
        <div className="mx-auto max-w-md px-5 py-16 text-center">
          <div className="rounded-2xl bg-amber-500/15 p-6 text-amber-200">{error}</div>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              href="/app"
              className="inline-flex h-11 items-center justify-center rounded-2xl bg-[#6C3BFF] px-5 text-sm font-semibold text-white"
            >
              Go to Dashboard
            </Link>
            <Link
              href="/"
              className="inline-flex h-11 items-center justify-center rounded-2xl border border-white/10 px-5 text-sm font-semibold text-white/80"
            >
              Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0f1419] text-white flex items-center justify-center">
      <div className="mx-auto max-w-md px-5 py-16 space-y-6">
        <div className="rounded-[28px] border border-white/10 bg-white/[0.04] p-6 backdrop-blur">
          <div className="text-lg font-semibold tracking-tight text-white/90">
            Payment received
          </div>
          <div className="mt-1 text-sm text-white/55">
            {status === "deployed" && deploymentId
              ? "Your deployment is complete!"
              : status === "deploying" || status === "paid"
                ? "Your deployment is being processed. This may take a minute..."
                : "Processing your payment and starting deployment."}
          </div>
        </div>

        <div className="rounded-[28px] border border-white/10 bg-white/[0.04] p-6 backdrop-blur">
          <div className="flex flex-wrap gap-3">
            {deploymentId && (
              <Link
                href={`/deploy/${encodeURIComponent(deploymentId)}`}
                className="inline-flex h-11 items-center justify-center rounded-2xl bg-white px-5 text-sm font-semibold text-black hover:bg-white/95"
              >
                View deployment
              </Link>
            )}
            <Link
              href="/app"
              className="inline-flex h-11 items-center justify-center rounded-2xl border border-white/10 bg-white/5 px-5 text-sm font-semibold text-white/80 hover:bg-white/10 hover:text-white"
            >
              Go to Dashboard
            </Link>
            <Link
              href="/app/billing"
              className="inline-flex h-11 items-center justify-center rounded-2xl border border-white/10 bg-white/5 px-5 text-sm font-semibold text-white/80 hover:bg-white/10 hover:text-white"
            >
              Billing
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
