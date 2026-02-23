"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAdminTheme } from "../AdminThemeContext";

type BotRow = {
  id: number;
  status: string;
  selectedModel: string;
  telegramBotUsername: string | null;
  containerId: string | null;
  vmId: string | null;
  owner: { id: number; email: string | null };
};

function ActionsDropdown({
  bot,
  basePath,
  busy,
  onAction,
  darkMode,
}: {
  bot: BotRow;
  basePath: string;
  busy: string | null;
  onAction: (botId: number, act: string) => void;
  darkMode: boolean;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    if (open) document.addEventListener("click", handleClickOutside);
    return () => document.removeEventListener("click", handleClickOutside);
  }, [open]);

  const actions = [
    { label: "Details", href: `/${basePath}/users/${encodeURIComponent(bot.owner.id)}` },
    { label: "Restart", act: "restart" },
    { label: "Stop", act: "stop" },
    { label: "Pause", act: "pause" },
    { label: "Resume", act: "resume" },
    { label: "Delete", act: "delete", danger: true },
  ];

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        disabled={!!busy}
        className="admin-btn flex items-center gap-1.5 px-2.5 py-1.5 text-[11px]"
      >
        Actions
        <svg className="h-3 w-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>
      {open && (
        <div className={`absolute right-0 top-full z-10 mt-1 min-w-[140px] rounded border py-1 shadow-lg ${
          darkMode ? "border-[#3f4149] bg-[#222327]" : "border-[#ddd] bg-white"
        }`}>
          {actions.map((a) =>
            a.href ? (
              <Link
                key={a.label}
                href={a.href}
                onClick={() => setOpen(false)}
                className={`block px-3 py-2 text-left text-xs hover:bg-white/5 ${darkMode ? "text-white/90" : "text-[#333]"}`}
              >
                {a.label}
              </Link>
            ) : (
              <button
                key={a.label}
                type="button"
                onClick={() => {
                  if (a.act) onAction(bot.id, a.act);
                  setOpen(false);
                }}
                className={`block w-full px-3 py-2 text-left text-xs hover:bg-white/5 ${
                  a.danger ? "text-red-500" : darkMode ? "text-white/90" : "text-[#333]"
                }`}
              >
                {a.label}
              </button>
            )
          )}
        </div>
      )}
    </div>
  );
}

export function BotTableClient({ initialBots, basePath = "admin" }: { initialBots: BotRow[]; basePath?: string }) {
  const router = useRouter();
  const darkMode = useAdminTheme();
  const [bots, setBots] = useState(initialBots);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setBots(initialBots);
  }, [initialBots]);

  async function action(botId: number, act: string) {
    setBusy(`${act}:${botId}`);
    setError(null);
    try {
      const res = await fetch("/api/admin/bots/action", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ botId, action: act }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(data?.error || "Failed.");
      }
      const data = (await res.json().catch(() => null)) as { bot?: BotRow } | null;
      if (data?.bot) {
        setBots((prev) => prev.map((b) => (b.id === data.bot!.id ? { ...b, ...data.bot! } : b)));
      } else if (act === "delete") {
        setBots((prev) => prev.filter((b) => b.id !== botId));
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-3">
      {error ? (
        <div className="rounded border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs text-red-200">
          {error}
        </div>
      ) : null}

      <div className="admin-table-wrap">
        <div className="overflow-x-auto">
          <table className="min-w-[1050px] w-full border-separate border-spacing-0">
            <thead>
              <tr>
                <th className="px-4 py-2.5 text-left">ID</th>
                <th className="px-4 py-2.5 text-left">Bot</th>
                <th className="px-4 py-2.5 text-left">Owner</th>
                <th className="px-4 py-2.5 text-left">Status</th>
                <th className="px-4 py-2.5 text-left">Model</th>
                <th className="px-4 py-2.5 text-left">Container</th>
                <th className="px-4 py-2.5 text-left">VM</th>
                <th className="px-4 py-2.5 text-left">Actions</th>
              </tr>
            </thead>
            <tbody>
              {bots.map((b) => (
                <tr className="text-white/85 hover:bg-[#28292e]">
                  <td className="px-4 py-2 text-xs font-mono text-white/80">
                    {b.id}
                  </td>
                  <td className="px-4 py-2 text-xs">
                    {b.telegramBotUsername ? `@${b.telegramBotUsername}` : `#${b.id}`}
                  </td>
                  <td className="px-4 py-2 text-xs">
                    <Link href={`/${basePath}/users/${encodeURIComponent(b.owner.id)}`} className="text-white/85 hover:text-white">
                      {b.owner.email ?? `#${b.owner.id}`}
                    </Link>
                  </td>
                  <td className="px-4 py-2 text-xs">{b.status}</td>
                  <td className="px-4 py-2 text-xs">{b.selectedModel}</td>
                  <td className="px-4 py-2 text-xs">
                    <span className="font-mono text-[11px] text-white/65">{b.containerId ?? "—"}</span>
                  </td>
                  <td className="px-4 py-2 text-xs">
                    <span className="font-mono text-[11px] text-white/65">{b.vmId ?? "—"}</span>
                  </td>
                  <td className="px-4 py-2 text-xs">
                    <ActionsDropdown bot={b} basePath={basePath} busy={busy} onAction={action} darkMode={darkMode} />
                  </td>
                </tr>
              ))}
              {bots.length === 0 ? (
                <tr>
                  <td className="px-4 py-6 text-center text-xs text-white/55" colSpan={8}>
                    No bots yet.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
