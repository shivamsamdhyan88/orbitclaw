import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { sealBotToken } from "@/lib/bot-secrets";
import { verifyTelegramToken } from "@/lib/verify-telegram-token";
import { writeGatewayToken } from "@/lib/gateway-token";
import {
  dockerAvailable,
  ensureCreditsWatcherRunning,
  ensureOpenClawImage,
  runCreditsGatewayContainer,
  type OpenClawModelConfig,
} from "@/lib/docker-cli";
import { getModelConfigFromDB } from "@/lib/get-model-config";
import { getAllProviderKeys } from "@/lib/get-all-provider-keys";

type DeployRequest = {
  defaultModel: "claude" | "gpt" | "gemini";
  channel: "telegram" | "discord" | "whatsapp";
  telegramBotToken: string | null;
  botName?: string | null;
  avatarUrl?: string | null;
};

function runtimeDir() {
  return path.join(process.cwd(), ".runtime");
}

async function fetchTelegramBotUsername(token: string): Promise<string | null> {
  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/getMe`, {
      method: "GET",
      headers: { "content-type": "application/json" },
      // avoid caching in server environments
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
  if (!session?.user?.email) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const user = await prisma.user.findUnique({
    where: { email: session.user.email },
    select: { id: true, status: true },
  });
  if (!user) {
    return NextResponse.json({ error: "User not found." }, { status: 500 });
  }
  if (user.status !== "active") {
    return NextResponse.json(
      { error: "Your account is not active. Please contact support." },
      { status: 403 }
    );
  }

  const body = (await req.json().catch(() => null)) as DeployRequest | null;
  if (!body) {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  if (body.channel !== "telegram") {
    return NextResponse.json(
      { error: "Only Telegram is supported right now." },
      { status: 400 }
    );
  }

  const token = (body.telegramBotToken || "").trim();
  if (token.length < 10) {
    return NextResponse.json(
      { error: "Telegram bot token is required." },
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

  const telegramBotUsername = await fetchTelegramBotUsername(token);

  const plan = await prisma.plan.findFirst({
    where: { active: true },
    orderBy: [{ sortOrder: "asc" }, { priceUsd: "asc" }],
  });
  const ramGb = plan?.ramGb ?? 2;
  const vCpu = plan?.vCpu ?? 2;

  const deploymentId =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  const gatewayToken =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID() + "-" + crypto.randomUUID().replace(/-/g, "")
      : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const apiSecret =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID() + "-" + crypto.randomUUID().replace(/-/g, "")
      : `${Date.now()}-${Math.random().toString(36).slice(2)}`;

  const bot = await prisma.bot.create({
    data: {
      ownerId: user.id,
      planId: plan?.id ?? null,
      name: (body.botName || "").trim() || null,
      avatarUrl: body.avatarUrl || null,
      selectedModel: body.defaultModel,
      telegramBotUsername,
      telegramBotTokenEnc: sealBotToken(token),
      apiSecret,
      status: "stopped",
    },
    select: { id: true, selectedModel: true },
  });

  let creditsModelConfig: CreditsBotModelConfig;
  let openclawModelConfig: OpenClawModelConfig;
  try {
    const modelConfig = await getModelConfigFromDB(body.defaultModel);
    openclawModelConfig = {
      apiKeyEnv: modelConfig.apiKeyEnv,
      apiKeyValue: modelConfig.apiKeyValue,
      modelEnv: modelConfig.modelEnv,
      modelValue: modelConfig.modelValue,
      agentModel: modelConfig.modelValue,
    };
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Invalid model configuration." },
      { status: 500 }
    );
  }

  const dockerOk = await dockerAvailable();
  if (!dockerOk) {
    return NextResponse.json(
      {
        error:
          "Docker is not running. Start Docker Desktop / Docker Engine, then try again.",
      },
      { status: 500 }
    );
  }

  const gatewayImageName = process.env.OPENCLAW_IMAGE || "openclaw-gateway:local";
  const creditsImageName = process.env.CREDITS_BOT_IMAGE || "openclaw-credits-bot:local";
  let appUrl = (process.env.APP_URL || process.env.NEXTAUTH_URL || "http://localhost:3000").replace(/\/$/, "");
  if (/^https?:\/\/localhost(:\d+)?(\/|$)/.test(appUrl)) {
    appUrl = appUrl.replace(/^https?:\/\/localhost/, "http://host.docker.internal");
  }

  await mkdir(path.join(runtimeDir(), "openclaw", String(bot.id)), { recursive: true });
  await ensureOpenClawImage(gatewayImageName);

  const providerKeys = await getAllProviderKeys();
  const gatewayContainerId = await runCreditsGatewayContainer({
    imageName: gatewayImageName,
    botId: String(bot.id),
    gatewayToken,
    telegramToken: token,
    modelConfig: openclawModelConfig,
    providerKeys,
    ramGb,
    vCpu,
  });

  await writeGatewayToken(String(bot.id), gatewayToken);

  await ensureCreditsWatcherRunning({
    imageName: creditsImageName,
    appUrl,
  });

  await prisma.bot.update({
    where: { id: bot.id },
    data: { containerId: gatewayContainerId, status: "running" },
  });

  // Grant default credits for direct deploy (no payment flow)
  const defaultCredits = Number(process.env.DEFAULT_DEPLOY_CREDITS || "5000");
  if (defaultCredits > 0) {
    await prisma.userAICredits.upsert({
      where: { userId: user.id },
      create: { userId: user.id, credits: defaultCredits },
      update: { credits: { increment: defaultCredits } },
    });
  }

  const dir = path.join(runtimeDir(), "deployments", deploymentId);
  await mkdir(dir, { recursive: true });

  // Never store secrets in plaintext on disk.
  await writeFile(
    path.join(dir, "request.json"),
    JSON.stringify(
      {
        createdAt: new Date().toISOString(),
        ownerEmail: session.user.email,
        botId: bot.id,
        defaultModel: body.defaultModel,
        channel: body.channel,
        telegramBotUsername,
        containerId: gatewayContainerId,
        status: "created",
      },
      null,
      2
    ),
    "utf8"
  );

  return NextResponse.json({ deploymentId, gatewayToken });
}

