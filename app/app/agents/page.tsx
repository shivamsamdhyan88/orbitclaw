import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/user-guard";
import { AgentsClient } from "./AgentsClient";

export default async function AgentsPage() {
  const { user } = await requireUser();

  const bots = await prisma.bot.findMany({
    where: { ownerId: user.id },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      avatarUrl: true,
      status: true,
      selectedModel: true,
      telegramBotUsername: true,
      createdAt: true,
    },
  });

  const usageByBot = await prisma.aICreditUsage.groupBy({
    by: ["botId"],
    where: { botId: { in: bots.map((b) => b.id) } },
    _sum: { costCents: true },
  });
  const usageMap = Object.fromEntries(
    usageByBot.map((u) => [u.botId ?? "", (u._sum.costCents ?? 0) / 100])
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <div className="text-2xl font-semibold tracking-tight text-white/90">
            Agents
          </div>
          <div className="mt-1 text-sm text-white/55">
            Your deployed AI agents
          </div>
        </div>
        <AgentsClient />
      </div>

      <div className="rounded-2xl oc-card-outline bg-transparent overflow-hidden">
        {bots.length === 0 ? (
          <div className="p-12 text-center">
            <div className="text-base font-medium text-[#EAEAEA]/70">No agents yet</div>
            <div className="mt-2 text-sm text-[#EAEAEA]/50">
              Deploy your first agent to get started.
            </div>
          <AgentsClient className="mt-6" />
        </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="bg-[#f8fafc] border-b border-black/10 text-left">
                  <th className="py-4 px-5 font-semibold text-[#1e1e1e]">
                    <span className="inline-flex items-center gap-1.5">
                      Agent Name
                      <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-black/5 text-[10px] font-medium text-[#666666]">↕</span>
                    </span>
                  </th>
                  <th className="py-4 px-5 font-semibold text-[#1e1e1e]">
                    <span className="inline-flex items-center gap-1.5">
                      Status
                      <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-black/5 text-[10px] font-medium text-[#666666]">↕</span>
                    </span>
                  </th>
                  <th className="py-4 px-5 font-semibold text-[#1e1e1e]">
                    <span className="inline-flex items-center gap-1.5">
                      Model
                      <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-black/5 text-[10px] font-medium text-[#666666]">↕</span>
                    </span>
                  </th>
                  <th className="py-4 px-5 font-semibold text-[#1e1e1e]">
                    <span className="inline-flex items-center gap-1.5">
                      Channel
                      <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-black/5 text-[10px] font-medium text-[#666666]">↕</span>
                    </span>
                  </th>
                  <th className="py-4 px-5 font-semibold text-[#1e1e1e]">
                    <span className="inline-flex items-center gap-1.5">
                      Usage
                      <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-black/5 text-[10px] font-medium text-[#666666]">↕</span>
                    </span>
                  </th>
                  <th className="py-4 px-5 w-12"></th>
                </tr>
              </thead>
              <tbody>
                {bots.map((bot) => (
                  <tr key={bot.id} className="border-b border-black/10 hover:bg-black/[0.02] transition">
                    <td className="py-3.5 px-5">
                      <Link href={`/app/agents/${bot.id}`} className="flex items-center gap-3 min-w-0">
                        {bot.avatarUrl ? (
                          <img src={bot.avatarUrl} alt="" className="h-9 w-9 rounded-xl object-cover shrink-0" />
                        ) : (
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#f3f4f6] text-sm font-semibold text-[#1e1e1e]">
                            {(bot.name || "A").slice(0, 1).toUpperCase()}
                          </div>
                        )}
                        <span className="font-medium text-[#EAEAEA]/90 truncate">
                          {bot.name || "Unnamed agent"}
                        </span>
                      </Link>
                    </td>
                    <td className="py-3.5 px-5">
                      <span className="inline-flex items-center gap-1.5">
                        <span
                          className={`inline-block h-2 w-2 rounded-full shrink-0 ${
                            bot.status === "running"
                              ? "bg-[#1e1e1e]"
                              : bot.status === "error"
                              ? "bg-red-500"
                              : "bg-amber-500"
                          }`}
                        />
                        <span className="text-[#EAEAEA]/80 capitalize">{bot.status}</span>
                      </span>
                    </td>
                    <td className="py-3.5 px-5 text-[#EAEAEA]/70">{bot.selectedModel || "—"}</td>
                    <td className="py-3.5 px-5 text-[#EAEAEA]/70">
                      {bot.telegramBotUsername ? `@${bot.telegramBotUsername}` : "—"}
                    </td>
                    <td className="py-3.5 px-5 text-[#EAEAEA]/70">
                      ${(usageMap[bot.id] ?? 0).toFixed(2)}
                    </td>
                    <td className="py-3.5 px-5">
                      <Link
                        href={`/app/agents/${bot.id}`}
                        className="inline-flex p-2 rounded-lg text-[#EAEAEA]/50 hover:text-[#EAEAEA]/90 hover:bg-black/[0.04] transition"
                        aria-label="View agent"
                      >
                        <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z" />
                        </svg>
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
