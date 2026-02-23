import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin-guard";
import { getAdminBasePath } from "@/lib/admin-path";
import { BotTableClient } from "./BotTableClient";

export default async function AdminBotsPage() {
  await requireAdmin();
  const basePath = await getAdminBasePath();

  const bots = await prisma.bot.findMany({
    orderBy: { createdAt: "desc" },
    take: 200,
    select: {
      id: true,
      status: true,
      selectedModel: true,
      telegramBotUsername: true,
      containerId: true,
      vmId: true,
      owner: { select: { id: true, email: true } },
    },
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-sm font-semibold text-white/90">Bots</div>
          <div className="mt-1 text-xs text-white/55">
            Running/Stopped/Error are MVP state flags. Wire real Docker/VM controls later.
          </div>
        </div>
      </div>

      <BotTableClient initialBots={bots} basePath={basePath} />
    </div>
  );
}

