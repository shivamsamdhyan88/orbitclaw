import path from "node:path";
import { mkdir } from "node:fs/promises";
import { prisma } from "@/lib/prisma";
import {
  dockerAvailable,
  ensureCreditsWatcherRunning,
  ensureOpenClawImage,
  runCreditsGatewayContainer,
  removeCreditsBotContainersByBotId,
  type OpenClawModelConfig,
} from "@/lib/docker-cli";
import { getModelConfigFromDB } from "@/lib/get-model-config";
import { getAllProviderKeys } from "@/lib/get-all-provider-keys";
import { readGatewayToken, writeGatewayToken } from "@/lib/gateway-token";

function runtimeDir() {
  return path.join(process.cwd(), ".runtime");
}

/**
 * Recreate both Gateway and Credits Bot with new token.
 * Session data (.runtime) is preserved – same host mount, never deleted.
 */
export async function recreateCreditsBotOnly(
  botId: number,
  telegramToken: string
): Promise<{ success: boolean; error?: string }> {
  const bot = await prisma.bot.findUnique({
    where: { id: botId },
    include: { plan: true },
  });
  if (!bot) return { success: false, error: "Bot not found" };
  if (!bot.apiSecret) return { success: false, error: "Bot has no apiSecret" };

  const dockerOk = await dockerAvailable();
  if (!dockerOk) return { success: false, error: "Docker is not running" };

  const ramGb = bot.plan?.ramGb ?? 2;
  const vCpu = bot.plan?.vCpu ?? 2;

  let gatewayToken = await readGatewayToken(String(bot.id));
  if (!gatewayToken) {
    gatewayToken =
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID() + "-" + crypto.randomUUID().replace(/-/g, "")
        : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    await writeGatewayToken(String(bot.id), gatewayToken);
  }

  const gatewayImageName = process.env.OPENCLAW_IMAGE || "openclaw-gateway:local";
  const creditsImageName = process.env.CREDITS_BOT_IMAGE || "openclaw-credits-bot:local";

  // Stop and remove both containers by name (session data in .runtime on host is preserved)
  await removeCreditsBotContainersByBotId(String(bot.id));

  await mkdir(path.join(runtimeDir(), "openclaw", String(bot.id)), { recursive: true });
  await ensureOpenClawImage(gatewayImageName);

  const model = bot.selectedModel as "claude" | "gpt" | "gemini";
  const modelConfig = await getModelConfigFromDB(model);
  const openclawModelConfig: OpenClawModelConfig = {
    apiKeyEnv: modelConfig.apiKeyEnv,
    apiKeyValue: modelConfig.apiKeyValue,
    modelEnv: modelConfig.modelEnv,
    modelValue: modelConfig.modelValue,
    agentModel: modelConfig.modelValue,
  };

  const providerKeys = await getAllProviderKeys();
  const gatewayContainerId = await runCreditsGatewayContainer({
    imageName: gatewayImageName,
    botId: String(bot.id),
    gatewayToken,
    telegramToken,
    modelConfig: openclawModelConfig,
    providerKeys,
    ramGb,
    vCpu,
  });

  let appUrl = (process.env.APP_URL || process.env.NEXTAUTH_URL || "http://localhost:3000").replace(
    /\/$/,
    ""
  );
  if (/^https?:\/\/localhost(:\d+)?(\/|$)/.test(appUrl)) {
    appUrl = appUrl.replace(/^https?:\/\/localhost/, "http://host.docker.internal");
  }

  await ensureCreditsWatcherRunning({
    imageName: creditsImageName,
    appUrl,
  });

  const containerId = gatewayContainerId;

  await prisma.bot.update({
    where: { id: bot.id },
    data: { containerId, status: "running", lastError: null },
  });

  return { success: true };
}
