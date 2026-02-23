import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/user-guard";
import { AgentDetailClient } from "./AgentDetailClient";

export default async function AgentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { user } = await requireUser();
  const { id } = await params;
  const botId = parseInt(id, 10);
  if (isNaN(botId)) notFound();

  const bot = await prisma.bot.findFirst({
    where: { id: botId, ownerId: user.id },
    select: {
      id: true,
      name: true,
      avatarUrl: true,
      status: true,
      selectedModel: true,
      telegramBotUsername: true,
      containerId: true,
      lastHeartbeatAt: true,
      lastError: true,
      createdAt: true,
    },
  });

  if (!bot) notFound();

  const usage = await prisma.aICreditUsage.aggregate({
    where: { botId: bot.id },
    _sum: { costCents: true, tokensUsed: true },
  });

  return (
    <div className="space-y-6">
      <Link
        href="/app/agents"
        className="text-xs text-white/60 hover:text-white"
      >
        ← Back to agents
      </Link>

      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div className="flex items-center gap-4">
          {bot.avatarUrl ? (
            <img
              src={bot.avatarUrl}
              alt=""
              className="h-16 w-16 rounded-2xl object-cover"
            />
          ) : (
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500/40 to-fuchsia-500/40 text-2xl font-semibold text-white/90">
              {(bot.name || "A").slice(0, 1).toUpperCase()}
            </div>
          )}
          <div>
            <div className="text-2xl font-semibold text-white/90">
              {bot.name || "Unnamed agent"}
            </div>
            <div className="mt-1 flex items-center gap-2">
              <span
                className={`inline-block h-2 w-2 rounded-full ${
                  bot.status === "running"
                    ? "bg-emerald-400"
                    : bot.status === "error"
                    ? "bg-red-400"
                    : "bg-amber-400/80"
                }`}
              />
              <span className="text-sm text-white/55 capitalize">
                {bot.status}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl bg-white/[0.03] p-6 shadow-lg shadow-black/10">
          <div className="text-sm font-semibold text-white/85">Details</div>
          <div className="mt-4 space-y-2 text-sm text-white/70">
            <div>
              Model: <span className="text-white/85">{bot.selectedModel}</span>
            </div>
            <div>
              Telegram:{" "}
              <span className="text-white/85">
                @{bot.telegramBotUsername || "—"}
              </span>
            </div>
            <div>
              Usage:{" "}
              <span className="text-white/85">
                ${((usage._sum.costCents ?? 0) / 100).toFixed(2)}
              </span>
            </div>
            <div>
              Tokens:{" "}
              <span className="text-white/85">
                {(usage._sum.tokensUsed ?? 0).toLocaleString()}
              </span>
            </div>
            <div className="text-[11px] text-white/45">
              Last heartbeat:{" "}
              {bot.lastHeartbeatAt
                ? bot.lastHeartbeatAt.toLocaleString()
                : "—"}
            </div>
            {bot.lastError && (
              <div className="rounded-xl bg-red-500/15 px-3 py-2 text-xs text-red-200">
                {bot.lastError}
              </div>
            )}
          </div>
        </div>

        <div className="rounded-2xl bg-white/[0.03] p-6 shadow-lg shadow-black/10">
          <div className="text-sm font-semibold text-white/85">Actions</div>
          <AgentDetailClient
            botId={bot.id}
            status={bot.status}
            userStatus={user.status}
          />
        </div>
      </div>
    </div>
  );
}
