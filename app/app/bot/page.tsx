import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/user-guard";
import { BotClient } from "./ui";

export default async function UserBotPage() {
  const { user } = await requireUser();

  const bot = await prisma.bot.findFirst({
    where: { ownerId: user.id },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      status: true,
      telegramBotUsername: true,
      selectedModel: true,
      containerId: true,
      vmId: true,
      createdAt: true,
    },
  });

  return <BotClient userStatus={user.status} bot={bot} />;
}

