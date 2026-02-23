import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { prisma } from "@/lib/prisma";
import { unsealBotToken } from "@/lib/bot-secrets";
import {
  dockerAvailable,
  ensureCreditsBotImage,
  ensureOpenClawImage,
  ensureCreditsWatcherRunning,
  runCreditsGatewayContainer,
  type OpenClawModelConfig,
} from "@/lib/docker-cli";
import { getModelConfigFromDB } from "@/lib/get-model-config";
import { getAllProviderKeys } from "@/lib/get-all-provider-keys";
import { writeGatewayToken } from "@/lib/gateway-token";

function runtimeDir() {
  return path.join(process.cwd(), ".runtime");
}

export async function executeDeployment(pendingDeploymentId: string): Promise<{
  success: boolean;
  deploymentId?: string;
  error?: string;
}> {
  const pending = await prisma.pendingDeployment.findUnique({
    where: { id: pendingDeploymentId, status: "paid" },
    include: { user: true, plan: true },
  });
  if (!pending) {
    return { success: false, error: "Pending deployment not found or not paid" };
  }

  let token: string;
  try {
    const t = unsealBotToken(pending.telegramBotTokenEnc);
    if (!t) throw new Error("Decrypt returned null");
    token = t;
  } catch {
    await prisma.pendingDeployment.update({
      where: { id: pendingDeploymentId },
      data: { status: "failed" },
    });
    return { success: false, error: "Failed to decrypt bot token" };
  }

  const model = pending.selectedModel as "claude" | "gpt" | "gemini";
  let openclawModelConfig: OpenClawModelConfig;
  try {
    const modelConfig = await getModelConfigFromDB(model);
    openclawModelConfig = {
      apiKeyEnv: modelConfig.apiKeyEnv,
      apiKeyValue: modelConfig.apiKeyValue,
      modelEnv: modelConfig.modelEnv,
      modelValue: modelConfig.modelValue,
      agentModel: modelConfig.modelValue,
    };
  } catch (e) {
    await prisma.pendingDeployment.update({
      where: { id: pendingDeploymentId },
      data: { status: "failed" },
    });
    return {
      success: false,
      error: e instanceof Error ? e.message : "Invalid model config",
    };
  }

  const dockerOk = await dockerAvailable();
  if (!dockerOk) {
    await prisma.pendingDeployment.update({
      where: { id: pendingDeploymentId },
      data: { status: "failed" },
    });
    return { success: false, error: "Docker is not running" };
  }

  await prisma.pendingDeployment.update({
    where: { id: pendingDeploymentId },
    data: { status: "deploying" },
  });

  try {
    const deploymentId =
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(16).slice(2)}`;

    const apiSecret =
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID() + "-" + crypto.randomUUID().replace(/-/g, "")
        : `${Date.now()}-${Math.random().toString(36).slice(2)}`;

    const ramGb = pending.plan?.ramGb ?? 2;
    const vCpu = pending.plan?.vCpu ?? 2;

    const bot = await prisma.bot.create({
      data: {
        ownerId: pending.userId,
        planId: pending.planId,
        name: pending.botName,
        avatarUrl: pending.avatarUrl,
        selectedModel: pending.selectedModel,
        telegramBotUsername: pending.telegramBotUsername,
        telegramBotTokenEnc: pending.telegramBotTokenEnc,
        apiSecret,
        status: "stopped",
      },
      select: { id: true },
    });

    const gatewayImageName = process.env.OPENCLAW_IMAGE || "openclaw-gateway:local";
    const creditsImageName = process.env.CREDITS_BOT_IMAGE || "openclaw-credits-bot:local";
    let appUrl = (process.env.APP_URL || process.env.NEXTAUTH_URL || "http://localhost:3000").replace(/\/$/, "");
    if (/^https?:\/\/localhost(:\d+)?(\/|$)/.test(appUrl)) {
      appUrl = appUrl.replace(/^https?:\/\/localhost/, "http://host.docker.internal");
    }
    const gatewayToken =
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID() + "-" + crypto.randomUUID().replace(/-/g, "")
        : `${Date.now()}-${Math.random().toString(36).slice(2)}`;

    await mkdir(path.join(runtimeDir(), "openclaw", String(bot.id)), { recursive: true });
    await ensureOpenClawImage(gatewayImageName);
    await ensureCreditsBotImage(creditsImageName);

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

    // Ensure user has initial credits from plan
    const planCredits = pending.plan?.aiCredits ?? 0;
    if (planCredits > 0) {
      await prisma.userAICredits.upsert({
        where: { userId: pending.userId },
        create: { userId: pending.userId, credits: planCredits },
        update: { credits: { increment: planCredits } },
      });
    }

    await prisma.pendingDeployment.update({
      where: { id: pendingDeploymentId },
      data: { status: "deployed", botId: bot.id, deploymentId },
    });

    const dir = path.join(runtimeDir(), "deployments", deploymentId);
    await mkdir(dir, { recursive: true });
    await writeFile(
      path.join(dir, "request.json"),
      JSON.stringify(
        {
          createdAt: new Date().toISOString(),
          ownerEmail: pending.user.email,
          botId: bot.id,
          defaultModel: pending.selectedModel,
          channel: "telegram",
          telegramBotUsername: pending.telegramBotUsername,
          containerId,
          status: "created",
        },
        null,
        2
      ),
      "utf8"
    );

    return { success: true, deploymentId };
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Deployment failed";
    await prisma.pendingDeployment.update({
      where: { id: pendingDeploymentId },
      data: { status: "failed" },
    });
    return { success: false, error: msg };
  }
}
