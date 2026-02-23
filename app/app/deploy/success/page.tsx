"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

export default function DeploySuccessPage() {
  const searchParams = useSearchParams();
  const sessionId = searchParams.get("session_id");
  const pendingDeploymentId = searchParams.get("pending_deployment_id");
  const [status, setStatus] = useState<string | null>(null);
  const [deploymentId, setDeploymentId] = useState<string | null>(null);

  useEffect(() => {
    if (!sessionId && !pendingDeploymentId) return;
    const check = async () => {
      const q = sessionId
        ? `session_id=${encodeURIComponent(sessionId)}`
        : `pending_deployment_id=${encodeURIComponent(pendingDeploymentId!)}`;
      const res = await fetch(`/api/deploy/status?${q}`);
      if (!res.ok) return;
      const data = (await res.json()) as { status?: string; deploymentId?: string };
      setStatus(data.status ?? null);
      setDeploymentId(data.deploymentId ?? null);
    };
    check();
    const interval = setInterval(check, 2000);
    return () => clearInterval(interval);
  }, [sessionId, pendingDeploymentId]);

  return (
    <div className="space-y-6">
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
              className="inline-flex h-11 items-center justify-center rounded-2xl bg-white px-5 text-sm font-semibold text-black transition hover:bg-white/95"
            >
              View deployment
            </Link>
          )}
          <Link
            href="/app"
            className="inline-flex h-11 items-center justify-center rounded-2xl border border-white/10 bg-white/5 px-5 text-sm font-semibold text-white/80 transition hover:bg-white/10 hover:text-white"
          >
            Go to Dashboard
          </Link>
          <Link
            href="/app/billing"
            className="inline-flex h-11 items-center justify-center rounded-2xl border border-white/10 bg-white/5 px-5 text-sm font-semibold text-white/80 transition hover:bg-white/10 hover:text-white"
          >
            Billing
          </Link>
        </div>
      </div>
    </div>
  );
}
