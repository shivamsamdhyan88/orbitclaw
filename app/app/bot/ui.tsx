"use client";

import { useMemo, useState } from "react";

type BotRow =
  | {
      id: number;
      status: string;
      telegramBotUsername: string | null;
      selectedModel: string;
      containerId: string | null;
      vmId: string | null;
      createdAt: Date;
    }
  | null;

function cx(...classes: Array<string | false | undefined | null>) {
  return classes.filter(Boolean).join(" ");
}

export function BotClient({
  userStatus,
  bot,
}: {
  userStatus: "active" | "unpaid" | "blocked";
  bot: BotRow;
}) {
  const [telegramToken, setTelegramToken] = useState("");
  const [model, setModel] = useState<"claude" | "gpt" | "gemini">("claude");
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showEditToken, setShowEditToken] = useState(false);
  const [editToken, setEditToken] = useState("");

  const canAct = userStatus === "active";

  const models = useMemo(
    () =>
      [
        { id: "claude", label: "Claude" },
        { id: "gpt", label: "GPT" },
        { id: "gemini", label: "Gemini" },
      ] as const,
    []
  );

  async function doDeploy() {
    setBusy("deploy");
    setError(null);
    setMessage(null);
    try {
      const res = await fetch("/api/deploy", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          defaultModel: model,
          channel: "telegram",
          telegramBotToken: telegramToken,
        }),
      });
      const data = (await res.json().catch(() => null)) as { error?: string } | null;
      if (!res.ok) throw new Error(data?.error || "Deploy failed.");
      setMessage("Deployment started. Refresh this page in a few seconds.");
      setTelegramToken("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Deploy failed.");
    } finally {
      setBusy(null);
    }
  }

  async function botAction(action: string) {
    if (!bot) return;
    setBusy(action);
    setError(null);
    setMessage(null);
    try {
      const res = await fetch("/api/app/bot/action", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ botId: bot.id, action }),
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

  async function doUpdateToken() {
    if (!bot) return;
    setBusy("editToken");
    setError(null);
    setMessage(null);
    try {
      const res = await fetch("/api/app/bot/update-token", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ botId: bot.id, newTelegramToken: editToken.trim() }),
      });
      const data = (await res.json().catch(() => null)) as { error?: string } | null;
      if (!res.ok) throw new Error(data?.error || "Update failed.");
      setMessage("Token updated. Bot restarted with new token.");
      setShowEditToken(false);
      setEditToken("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Update failed.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="rounded-[28px] border border-white/10 bg-white/[0.04] p-6 backdrop-blur">
        <div className="text-lg font-semibold tracking-tight text-white/90">
          My Bot
        </div>
        <div className="mt-1 text-sm text-white/55">
          Connect Telegram and deploy your ClawDBot.
        </div>
      </div>

      {userStatus !== "active" ? (
        <div className="rounded-[28px] border border-yellow-500/20 bg-yellow-500/10 p-6 text-sm text-yellow-100">
          Your account is <span className="font-semibold">{userStatus}</span>. Please
          resolve billing/support before managing bots.
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="rounded-[28px] border border-white/10 bg-white/[0.04] p-6 backdrop-blur">
          <div className="text-sm font-semibold text-white/85">
            {bot ? "Current bot" : "Create your first bot"}
          </div>
          <div className="mt-3 space-y-2 text-sm text-white/70">
            <div>
              Status:{" "}
              <span className="font-medium text-white/85">{bot?.status ?? "—"}</span>
            </div>
            <div>
              Username:{" "}
              <span className="font-medium text-white/85">
                {bot?.telegramBotUsername ? `@${bot.telegramBotUsername}` : "—"}
              </span>
            </div>
            <div>
              Model:{" "}
              <span className="font-medium text-white/85">
                {bot?.selectedModel ?? "—"}
              </span>
            </div>
            <div className="text-[11px] text-white/45">
              Container:{" "}
              <span className="font-mono text-white/65">{bot?.containerId ?? "—"}</span>
            </div>
          </div>

          {bot ? (
            <div className="mt-5 flex flex-wrap gap-2">
              <button
                disabled={!canAct || !!busy}
                onClick={() => botAction("pause")}
                className={cx(
                  "rounded-full border px-3 py-1.5 text-xs",
                  "border-white/10 bg-white/5 text-white/70 hover:bg-white/10 hover:text-white",
                  (!canAct || !!busy) && "opacity-60"
                )}
              >
                Pause
              </button>
              <button
                disabled={!canAct || !!busy}
                onClick={() => botAction("resume")}
                className={cx(
                  "rounded-full border px-3 py-1.5 text-xs",
                  "border-white/10 bg-white/5 text-white/70 hover:bg-white/10 hover:text-white",
                  (!canAct || !!busy) && "opacity-60"
                )}
              >
                Resume
              </button>
              <button
                disabled={!canAct || !!busy}
                onClick={() => botAction("restart")}
                className={cx(
                  "rounded-full border px-3 py-1.5 text-xs",
                  "border-white/10 bg-white/5 text-white/70 hover:bg-white/10 hover:text-white",
                  (!canAct || !!busy) && "opacity-60"
                )}
              >
                Restart
              </button>
              <button
                disabled={!canAct || !!busy}
                onClick={() => botAction("stop")}
                className={cx(
                  "rounded-full border px-3 py-1.5 text-xs",
                  "border-white/10 bg-white/5 text-white/70 hover:bg-white/10 hover:text-white",
                  (!canAct || !!busy) && "opacity-60"
                )}
              >
                Stop
              </button>
              <button
                disabled={!canAct || !!busy}
                onClick={() => botAction("delete")}
                className={cx(
                  "rounded-full border px-3 py-1.5 text-xs",
                  "border-red-500/30 bg-red-500/10 text-red-100 hover:bg-red-500/15",
                  (!canAct || !!busy) && "opacity-60"
                )}
              >
                Delete
              </button>
              <button
                disabled={!canAct || !!busy}
                onClick={() => setShowEditToken(true)}
                className={cx(
                  "rounded-full border px-3 py-1.5 text-xs",
                  "border-emerald-500/30 bg-emerald-500/10 text-emerald-100 hover:bg-emerald-500/15",
                  (!canAct || !!busy) && "opacity-60"
                )}
              >
                Edit token
              </button>
            </div>
          ) : null}
        </div>

        <div className="rounded-[28px] border border-white/10 bg-white/[0.04] p-6 backdrop-blur">
          <div className="text-sm font-semibold text-white/85">Deploy / Connect</div>
          <div className="mt-1 text-xs text-white/55">
            Paste your Telegram bot token from <span className="font-medium">@BotFather</span>.
          </div>

          <div className="mt-4 space-y-3">
            <label className="block">
              <div className="text-xs font-medium text-white/75">Default model</div>
              <select
                value={model}
                onChange={(e) =>
                  setModel(e.target.value as "claude" | "gpt" | "gemini")
                }
                className="mt-2 h-11 w-full rounded-2xl border border-white/10 bg-black/30 px-4 text-sm text-white outline-none focus:border-white/25"
                disabled={!canAct || !!busy}
              >
                {models.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <div className="text-xs font-medium text-white/75">Telegram bot token</div>
              <input
                value={telegramToken}
                onChange={(e) => setTelegramToken(e.target.value)}
                placeholder="123456:ABCDEF..."
                className="mt-2 h-11 w-full rounded-2xl border border-white/10 bg-black/30 px-4 text-sm text-white outline-none focus:border-white/25"
                autoComplete="off"
                spellCheck={false}
                disabled={!canAct || !!busy}
              />
            </label>

            <button
              type="button"
              onClick={doDeploy}
              disabled={!canAct || !!busy || telegramToken.trim().length < 10}
              className="inline-flex h-11 w-full items-center justify-center rounded-2xl bg-white px-4 text-sm font-semibold text-black transition hover:bg-white/95 disabled:opacity-60"
            >
              {busy === "deploy" ? "Deploying..." : "Deploy"}
            </button>
          </div>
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

      {showEditToken && bot ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="mx-4 w-full max-w-md rounded-2xl border border-white/10 bg-zinc-900 p-6 shadow-xl">
            <div className="text-sm font-semibold text-white/90">Edit Telegram Token</div>
            <div className="mt-1 text-xs text-white/55">
              Paste new token from @BotFather. Bot will restart with new token.
            </div>
            <input
              value={editToken}
              onChange={(e) => setEditToken(e.target.value)}
              placeholder="123456:ABCDEF..."
              className="mt-4 h-11 w-full rounded-2xl border border-white/10 bg-black/30 px-4 text-sm text-white outline-none focus:border-white/25"
              autoComplete="off"
              spellCheck={false}
              disabled={!!busy}
            />
            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setShowEditToken(false);
                  setEditToken("");
                }}
                disabled={!!busy}
                className="flex-1 rounded-xl border border-white/10 px-4 py-2 text-sm text-white/80 hover:bg-white/5 disabled:opacity-60"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={doUpdateToken}
                disabled={!!busy || editToken.trim().length < 10}
                className="flex-1 rounded-xl bg-emerald-500 px-4 py-2 text-sm font-medium text-black hover:bg-emerald-400 disabled:opacity-60"
              >
                {busy === "editToken" ? "Updating..." : "Update"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

