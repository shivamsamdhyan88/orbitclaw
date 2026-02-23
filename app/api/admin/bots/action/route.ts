import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAdminEmailFromRequest } from "@/lib/admin-guard";
import { recordAdminEvent } from "@/lib/admin-events";
import {
  dockerAvailable,
  removeCreditsBotContainers,
  startCreditsBotContainers,
  stopCreditsBotContainers,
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
  const actorEmail = await getAdminEmailFromRequest();
  if (!actorEmail) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await req.json().catch(() => null)) as Body | null;
  const rawBotId = body?.botId;
  const botId = typeof rawBotId === "number" ? rawBotId : parseInt(String(rawBotId ?? ""), 10);
  if (!rawBotId || isNaN(botId) || !body?.action) {
    return NextResponse.json({ error: "Missing botId/action." }, { status: 400 });
  }

  if (body.action === "delete") {
    const bot = await prisma.bot.findUnique({
      where: { id: botId },
      select: { id: true, ownerId: true, telegramBotUsername: true, containerId: true },
    });
    if (!bot) return NextResponse.json({ error: "Bot not found." }, { status: 404 });

    if (bot.containerId && (await dockerAvailable())) {
      await removeCreditsBotContainers(String(bot.id), bot.containerId);
    }

    await prisma.bot.delete({ where: { id: bot.id } });
    await recordAdminEvent({
      actorEmail,
      type: "bot.deleted",
      botId: bot.id,
      userId: bot.ownerId,
      message: bot.telegramBotUsername ? `@${bot.telegramBotUsername}` : undefined,
    });
    return NextResponse.json({ ok: true });
  }

  const status = nextStatus(body.action);
  if (!status) {
    return NextResponse.json({ error: "Invalid action." }, { status: 400 });
  }

  const bot = await prisma.bot.findUnique({
    where: { id: botId },
    select: {
      id: true,
      ownerId: true,
      status: true,
      telegramBotUsername: true,
      containerId: true,
      vmId: true,
    },
  });
  if (!bot) return NextResponse.json({ error: "Bot not found." }, { status: 404 });

  // Try to perform real Docker actions (local MVP). If Docker not available,
  // we still update DB status so admin can manage state manually.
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
    select: {
      id: true,
      ownerId: true,
      status: true,
      telegramBotUsername: true,
      containerId: true,
      vmId: true,
    },
  });

  await recordAdminEvent({
    actorEmail,
    type: `bot.${body.action}`,
    botId: updated.id,
    userId: updated.ownerId,
    message: updated.telegramBotUsername ? `@${updated.telegramBotUsername}` : undefined,
  });

  return NextResponse.json({ ok: true, bot: updated });
}

