"use client";

import { useState } from "react";

export function AgentDetailClient({
  botId,
  status,
  userStatus,
}: {
  botId: number;
  status: string;
  userStatus: string;
}) {
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const canAct = userStatus === "active";

  async function botAction(action: string) {
    setBusy(action);
    setError(null);
    setMessage(null);
    try {
      const res = await fetch("/api/app/bot/action", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ botId, action }),
      });
      const data = (await res.json().catch(() => null)) as { error?: string } | null;
      if (!res.ok) throw new Error(data?.error || "Action failed.");
      setMessage(`Action "${action}" sent. Refresh to see updated status.`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Action failed.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="mt-4 space-y-3">
      <div className="flex flex-wrap gap-2">
        <button
          disabled={!canAct || !!busy}
          onClick={() => botAction("pause")}
          className="rounded-xl bg-white/[0.05] px-4 py-2 text-sm text-white/75 hover:bg-white/[0.08] disabled:opacity-60 transition"
        >
          Pause
        </button>
        <button
          disabled={!canAct || !!busy}
          onClick={() => botAction("resume")}
          className="rounded-xl bg-white/[0.05] px-4 py-2 text-sm text-white/75 hover:bg-white/[0.08] disabled:opacity-60 transition"
        >
          Resume
        </button>
        <button
          disabled={!canAct || !!busy}
          onClick={() => botAction("restart")}
          className="rounded-xl bg-white/[0.05] px-4 py-2 text-sm text-white/75 hover:bg-white/[0.08] disabled:opacity-60 transition"
        >
          Restart
        </button>
        <button
          disabled={!canAct || !!busy}
          onClick={() => botAction("stop")}
          className="rounded-xl bg-white/[0.05] px-4 py-2 text-sm text-white/75 hover:bg-white/[0.08] disabled:opacity-60 transition"
        >
          Stop
        </button>
        <button
          disabled={!canAct || !!busy}
          onClick={() => botAction("delete")}
          className="rounded-xl bg-red-500/15 px-4 py-2 text-sm text-red-200 hover:bg-red-500/20 disabled:opacity-60 transition"
        >
          Delete
        </button>
      </div>
      {message && (
        <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-100">
          {message}
        </div>
      )}
      {error && (
        <div className="rounded-2xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-xs text-red-200">
          {error}
        </div>
      )}
    </div>
  );
}
