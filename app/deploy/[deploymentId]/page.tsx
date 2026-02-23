import { readFile } from "node:fs/promises";
import path from "node:path";
import Link from "next/link";

function runtimePath(deploymentId: string) {
  return path.join(process.cwd(), ".runtime", "deployments", deploymentId);
}

type DeployRecord = {
  createdAt: string;
  defaultModel: string;
  channel: string;
  status: string;
};

async function readRecord(deploymentId: string): Promise<DeployRecord | null> {
  try {
    const p = path.join(runtimePath(deploymentId), "request.json");
    const raw = await readFile(p, "utf8");
    const parsed = JSON.parse(raw) as DeployRecord & { telegramBotToken?: string };
    // Never render secrets.
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { telegramBotToken, ...safe } = parsed;
    return safe;
  } catch {
    return null;
  }
}

export default async function DeployPage({
  params,
}: {
  params: Promise<{ deploymentId: string }>;
}) {
  const { deploymentId } = await params;
  const record = await readRecord(deploymentId);

  return (
    <div className="min-h-screen bg-[#0f1419] text-white">
      <div className="mx-auto max-w-3xl px-5 py-10">
        <Link className="text-xs text-white/60 hover:text-white" href="/">
          ← Back
        </Link>

        <h1 className="mt-6 text-2xl font-semibold tracking-tight">
          Deployment
        </h1>
        <p className="mt-2 text-sm text-white/60">
          Deployment id: <span className="font-mono text-white/80">{deploymentId}</span>
        </p>

        <div className="mt-6 rounded-2xl bg-white/[0.03] p-6 shadow-lg shadow-black/10">
          {!record ? (
            <div className="text-sm text-white/70">
              Deployment not found.
            </div>
          ) : (
            <div className="space-y-3 text-sm text-white/75">
              <div className="flex items-center justify-between gap-4">
                <span>Created</span>
                <span className="text-white/80">{new Date(record.createdAt).toLocaleString()}</span>
              </div>
              <div className="flex items-center justify-between gap-4">
                <span>Default model</span>
                <span className="text-white/80">{record.defaultModel}</span>
              </div>
              <div className="flex items-center justify-between gap-4">
                <span>Channel</span>
                <span className="text-white/80">{record.channel}</span>
              </div>
              <div className="flex items-center justify-between gap-4">
                <span>Status</span>
                <span className="rounded-full bg-white/[0.08] px-3 py-1 text-xs text-white/80">
                  {record.status}
                </span>
              </div>

              <div className="mt-5 rounded-xl bg-white/[0.04] p-4 text-xs text-white/60">
                Next step: we’ll connect this page to Stripe (checkout + webhook) and
                then kick off Docker/VM provisioning, streaming logs here.
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

