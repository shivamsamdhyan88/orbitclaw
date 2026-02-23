import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { sealBotToken } from "@/lib/bot-secrets";
import { verifyTelegramToken } from "@/lib/verify-telegram-token";

export const runtime = "nodejs";

type Body = {
  planId?: string;
  botName?: string | null;
  avatarUrl?: string | null;
  defaultModel: "claude" | "gpt" | "gemini";
  telegramBotToken: string | null;
};

async function fetchTelegramBotUsername(token: string): Promise<string | null> {
  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/getMe`, {
      method: "GET",
      headers: { "content-type": "application/json" },
      cache: "no-store",
    });
    if (!res.ok) return null;
    const data = (await res.json().catch(() => null)) as
      | { ok?: boolean; result?: { username?: string } }
      | null;
    const username = data?.result?.username;
    return typeof username === "string" && username.length > 0 ? username : null;
  } catch {
    return null;
  }
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  const userId = (session?.user as { id?: number } | undefined)?.id;
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await req.json().catch(() => null)) as Body | null;
  if (!body?.telegramBotToken?.trim()) {
    return NextResponse.json(
      { error: "Telegram bot token is required." },
      { status: 400 }
    );
  }

  const token = body.telegramBotToken.trim();
  if (token.length < 10) {
    return NextResponse.json(
      { error: "Invalid Telegram bot token." },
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

  const plan = body.planId
    ? await prisma.plan.findUnique({
        where: { id: body.planId, active: true },
      })
    : await prisma.plan.findFirst({
        where: {
          active: true,
          priceUsd: { gt: 0 },
        },
        orderBy: [{ sortOrder: "asc" }, { priceUsd: "asc" }],
      });
  if (!plan) {
    return NextResponse.json(
      { error: "No active plan found. Contact admin to configure plans." },
      { status: 404 }
    );
  }

  const priceUsd = plan.priceUsd ?? 0;
  const amountCents = priceUsd > 0 ? Math.round(priceUsd * 100) : 0;
  if (amountCents <= 0) {
    return NextResponse.json(
      { error: "Plan has no price. Contact admin." },
      { status: 400 }
    );
  }

  const telegramBotUsername = await fetchTelegramBotUsername(token);

  const pending = await prisma.pendingDeployment.create({
    data: {
      userId,
      planId: plan.id,
      amountCents,
      botName: (body.botName || "").trim() || null,
      avatarUrl: body.avatarUrl || null,
      selectedModel: body.defaultModel,
      telegramBotTokenEnc: sealBotToken(token),
      telegramBotUsername,
      status: "pending_payment",
    },
  });

  const invoice = await prisma.invoice.create({
    data: {
      userId,
      amountCents,
      status: "pending",
      description: `Deployment: ${plan.name} plan`,
      pendingDeploymentId: pending.id,
    },
  });

  return NextResponse.json({
    pendingDeploymentId: pending.id,
    invoiceId: invoice.id,
    amountCents,
    planName: plan.name,
  });
}
