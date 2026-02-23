import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { recordAdminEvent } from "@/lib/admin-events";
import {
  dockerAvailable,
  removeCreditsBotContainers,
  removeContainer,
  restartContainer,
  startCreditsBotContainers,
  startContainer,
  stopCreditsBotContainers,
  stopContainer,
} from "@/lib/docker-cli";

export const runtime = "nodejs";

type Body = {
  botId?: number | string;
  action?: "pause" | "resume" | "stop" | "restart" | "delete";
};

function nextStatus(action: Body["action"]) {
  switch (action) {
    case "pause":
      return "paused" as const;
    case "resume":
      return "running" as const;
    case "stop":
      return "stopped" as const;
    case "restart":
      return "running" as const;
    default:
      return null;
  }
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  const email = session?.user?.email;
  if (!email) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = (await req.json().catch(() => null)) as Body | null;
  const rawBotId = body?.botId;
  const botId = typeof rawBotId === "number" ? rawBotId : parseInt(String(rawBotId ?? ""), 10);
  if (!rawBotId || isNaN(botId) || !body?.action) {
    return NextResponse.json({ error: "Missing botId/action." }, { status: 400 });
  }

  const user = await prisma.user.findUnique({
    where: { email },
    select: { id: true, status: true },
  });
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (user.status !== "active") {
    return NextResponse.json(
      { error: "Account not active." },
      { status: 403 }
    );
  }

  const bot = await prisma.bot.findUnique({
    where: { id: botId },
    select: { id: true, ownerId: true, containerId: true, telegramBotUsername: true },
  });
  if (!bot || bot.ownerId !== user.id) {
    return NextResponse.json({ error: "Bot not found." }, { status: 404 });
  }

  if (body.action === "delete") {
    if (bot.containerId && (await dockerAvailable())) {
      await removeCreditsBotContainers(String(bot.id), bot.containerId);
    }
    await prisma.bot.delete({ where: { id: bot.id } });
    await recordAdminEvent({
      actorEmail: email,
      type: "user.bot.deleted",
      userId: user.id,
      botId: bot.id,
      message: bot.telegramBotUsername ? `@${bot.telegramBotUsername}` : undefined,
    });
    return NextResponse.json({ ok: true });
  }

  const status = nextStatus(body.action);
  if (!status) return NextResponse.json({ error: "Invalid action." }, { status: 400 });

  if (bot.containerId && (await dockerAvailable())) {
    if (body.action === "stop" || body.action === "pause") {
      await stopCreditsBotContainers(String(bot.id), bot.containerId);
    } else if (body.action === "resume") {
      await startCreditsBotContainers(String(bot.id), bot.containerId);
    } else if (body.action === "restart") {
      await stopCreditsBotContainers(String(bot.id), bot.containerId);
      await startCreditsBotContainers(String(bot.id), bot.containerId);
    }
  }

  const updated = await prisma.bot.update({
    where: { id: bot.id },
    data: { status, lastError: null },
    select: { id: true, status: true },
  });

  await recordAdminEvent({
    actorEmail: email,
    type: `user.bot.${body.action}`,
    userId: user.id,
    botId: bot.id,
    message: bot.telegramBotUsername ? `@${bot.telegramBotUsername}` : undefined,
  });

  return NextResponse.json({ ok: true, bot: updated });
}

