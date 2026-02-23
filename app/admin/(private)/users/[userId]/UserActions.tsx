"use client";

import { useMemo, useState } from "react";

type BotRow = {
  id: number;
  status: string;
  telegramBotUsername: string | null;
  containerId: string | null;
  vmId: string | null;
  selectedModel: string;
};

export function UserActions({
  userId,
  currentStatus,
  bots,
}: {
  userId: number;
  currentStatus: "active" | "unpaid" | "blocked";
  bots: BotRow[];
}) {
  const [status, setStatus] = useState(currentStatus);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const statusOptions = useMemo(
    () =>
      [
        { id: "active", label: "Active" },
        { id: "unpaid", label: "Unpaid" },
        { id: "blocked", label: "Blocked" },
      ] as const,
    []
  );

  async function setUserStatus(next: (typeof statusOptions)[number]["id"]) {
    setBusy("user-status");
    setError(null);
    setMessage(null);
    try {
      const res = await fetch("/api/admin/users/status", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ userId, status: next }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(data?.error || "Failed.");
      }
      setStatus(next);
      setMessage(`User status set to ${next}.`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed.");
    } finally {
      setBusy(null);
    }
  }

  async function botAction(botId: number, action: string) {
    setBusy(`${action}:${botId}`);
    setError(null);
    setMessage(null);
    try {
      const res = await fetch("/api/admin/bots/action", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ botId, action }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(data?.error || "Failed.");
      }
      setMessage(`Bot action "${action}" queued (MVP state change). Refresh to see latest.`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-4">
      <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-5">
        <div className="text-xs font-medium text-white/70">User status</div>
        <div className="mt-3 flex flex-wrap gap-2">
          {statusOptions.map((o) => (
            <button
              key={o.id}
              type="button"
              onClick={() => setUserStatus(o.id)}
              disabled={busy === "user-status"}
              className={[
                "rounded-full border px-3 py-1.5 text-xs transition",
                status === o.id
                  ? "border-white/25 bg-white/10 text-white"
                  : "border-white/10 bg-white/5 text-white/70 hover:bg-white/10 hover:text-white",
              ].join(" ")}
            >
              {o.label}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-5">
        <div className="text-sm font-semibold text-white/85">Bots</div>
        <div className="mt-1 text-xs text-white/55">
          Actions are MVP “state changes + event logs”. Wire real container/VM calls later.
        </div>

        <div className="mt-4 space-y-3">
          {bots.length === 0 ? (
            <div className="text-xs text-white/55">No bots for this user.</div>
          ) : (
            bots.map((b) => (
              <div
                key={b.id}
                className="rounded-2xl border border-white/10 bg-black/30 p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="text-xs text-white/70">
                    <span className="font-medium text-white/85">
                      {b.telegramBotUsername ? `@${b.telegramBotUsername}` : "Bot"}
                    </span>{" "}
                    <span className="text-white/45">·</span>{" "}
                    <span className="text-white/60">model</span>{" "}
                    <span className="font-medium text-white/75">{b.selectedModel}</span>
                  </div>
                  <div className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] text-white/70">
                    {b.status}
                  </div>
                </div>

                <div className="mt-3 grid grid-cols-1 gap-2 text-[11px] text-white/55 md:grid-cols-2">
                  <div>
                    Container:{" "}
                    <span className="font-mono text-white/70">{b.containerId ?? "—"}</span>
                  </div>
                  <div>
                    VM: <span className="font-mono text-white/70">{b.vmId ?? "—"}</span>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => botAction(b.id, "pause")}
                    disabled={!!busy}
                    className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-white/70 hover:bg-white/10 hover:text-white disabled:opacity-60"
                  >
                    Pause
                  </button>
                  <button
                    type="button"
                    onClick={() => botAction(b.id, "resume")}
                    disabled={!!busy}
                    className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-white/70 hover:bg-white/10 hover:text-white disabled:opacity-60"
                  >
                    Resume
                  </button>
                  <button
                    type="button"
                    onClick={() => botAction(b.id, "restart")}
                    disabled={!!busy}
                    className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-white/70 hover:bg-white/10 hover:text-white disabled:opacity-60"
                  >
                    Restart container
                  </button>
                  <button
                    type="button"
                    onClick={() => botAction(b.id, "stop")}
                    disabled={!!busy}
                    className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-white/70 hover:bg-white/10 hover:text-white disabled:opacity-60"
                  >
                    Stop
                  </button>
                  <button
                    type="button"
                    onClick={() => botAction(b.id, "delete")}
                    disabled={!!busy}
                    className="rounded-full border border-red-500/30 bg-red-500/10 px-3 py-1.5 text-xs text-red-100 hover:bg-red-500/15 disabled:opacity-60"
                  >
                    Delete bot
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {message ? (
        <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-100">
          {message}
        </div>
      ) : null}
      {error ? (
        <div className="rounded-2xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-xs text-red-200">
          {error}
        </div>
      ) : null}

      <div className="text-[11px] text-white/45">
        Current status: <span className="font-medium text-white/65">{status}</span>
      </div>
    </div>
  );
}

