import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { sealBotToken } from "@/lib/bot-secrets";
import { verifyTelegramToken } from "@/lib/verify-telegram-token";
import { recreateCreditsBotOnly } from "@/lib/recreate-credits-bot";

export const runtime = "nodejs";

const TOKEN_FORMAT = /^\d+:[A-Za-z0-9_-]+$/;
const RATE_LIMIT_MS = 2 * 60 * 1000; // 2 min per bot

const lastUpdateByBot = new Map<number, number>();

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  const userId = (session?.user as { id?: number } | undefined)?.id;
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: { botId?: number; newTelegramToken?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const botId = typeof body.botId === "number" ? body.botId : parseInt(String(body.botId ?? ""), 10);
  const token = (body.newTelegramToken ?? "").trim();

  if (!botId || isNaN(botId)) {
    return NextResponse.json({ error: "botId required" }, { status: 400 });
  }
  if (!token || token.length < 10) {
    return NextResponse.json(
      { error: "Invalid Telegram bot token. Verify from @BotFather." },
      { status: 400 }
    );
  }
  if (!TOKEN_FORMAT.test(token)) {
    return NextResponse.json(
      { error: "Invalid token format. Expected format: 123456:ABCdef..." },
      { status: 400 }
    );
  }

  const tokenValid = await verifyTelegramToken(token);
  if (!tokenValid) {
    return NextResponse.json(
      { error: "Invalid Telegram bot token. Verify from @BotFather." },
      { status: 400 }
    );
  }

  const now = Date.now();
  const last = lastUpdateByBot.get(botId);
  if (last != null && now - last < RATE_LIMIT_MS) {
    return NextResponse.json(
      { error: "Please wait 2 minutes before updating token again." },
      { status: 429 }
    );
  }

  const bot = await prisma.bot.findUnique({
    where: { id: botId },
    select: { id: true, ownerId: true },
  });
  if (!bot || bot.ownerId !== userId) {
    return NextResponse.json({ error: "Bot not found" }, { status: 404 });
  }

  const sealed = sealBotToken(token);
  await prisma.bot.update({
    where: { id: botId },
    data: { telegramBotTokenEnc: sealed },
  });

  const result = await recreateCreditsBotOnly(botId, token);
  lastUpdateByBot.set(botId, now);

  if (!result.success) {
    return NextResponse.json(
      { error: result.error ?? "Failed to recreate bot" },
      { status: 500 }
    );
  }

  return NextResponse.json({ ok: true, message: "Token updated. Bot restarted." });
}
