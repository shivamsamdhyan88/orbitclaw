import { execFile } from "node:child_process";
import path from "node:path";
import { prisma } from "@/lib/prisma";
import { getModelConfigFromDB } from "@/lib/get-model-config";
import { getAllProviderKeys } from "@/lib/get-all-provider-keys";
import { unsealBotToken } from "@/lib/bot-secrets";
import {
  dockerAvailable,
  ensureOpenClawImage,
  runCreditsGatewayContainer,
  type OpenClawModelConfig,
} from "@/lib/docker-cli";

const PROVIDER_TO_MODEL = {
  anthropic: "claude" as const,
  openai: "gpt" as const,
  google: "gemini" as const,
} as const;

type Provider = keyof typeof PROVIDER_TO_MODEL;

function execFileAsync(
  file: string,
  args: string[],
  options?: { timeoutMs?: number }
) {
  return new Promise<{ stdout: string; stderr: string }>((resolve, reject) => {
    execFile(
      file,
      args,
      {
        timeout: options?.timeoutMs ?? 10000,
        windowsHide: true,
        maxBuffer: 2 * 1024 * 1024,
      },
      (err, stdout, stderr) => {
        if (err) reject(err);
        else resolve({ stdout: String(stdout), stderr: String(stderr) });
      }
    );
  });
}

async function getGatewayTokenFromContainer(botId: string): Promise<string | null> {
  const name = `openclaw-gateway-${botId}`;
  try {
    const { stdout } = await execFileAsync("docker", [
      "inspect",
      "--format",
      "{{json .Config.Env}}",
      name,
    ], { timeoutMs: 5000 });
    const env = JSON.parse(stdout) as string[];
    const tokenEntry = env.find((e) => e.startsWith("OPENCLAW_GATEWAY_TOKEN="));
    if (!tokenEntry) return null;
    return tokenEntry.slice("OPENCLAW_GATEWAY_TOKEN=".length) || null;
  } catch {
    return null;
  }
}

async function stopAndRemoveGateway(botId: string): Promise<boolean> {
  const name = `openclaw-gateway-${botId}`;
  try {
    await execFileAsync("docker", ["stop", name], { timeoutMs: 15000 });
  } catch {
    // Container may already be stopped
  }
  try {
    await execFileAsync("docker", ["rm", name], { timeoutMs: 5000 });
  } catch {
    // Container may not exist
  }
  return true;
}

/**
 * Restarts all gateway containers for bots using the given provider.
 * Fetches fresh API keys from AIProvider and applies them.
 * Silently skips if Docker is unavailable.
 */
export async function restartGatewaysForProvider(
  provider: "openai" | "anthropic" | "google"
): Promise<void> {
  const selectedModel = PROVIDER_TO_MODEL[provider];
  if (!selectedModel) return;

  const dockerOk = await dockerAvailable();
  if (!dockerOk) return;

  const bots = await prisma.bot.findMany({
    where: {
      selectedModel,
      status: "running",
      containerId: { not: null },
    },
    select: { id: true, telegramBotTokenEnc: true, plan: { select: { ramGb: true, vCpu: true } } },
  });

  const gatewayImageName = process.env.OPENCLAW_IMAGE || "openclaw-gateway:local";

  const { mkdir } = await import("node:fs/promises");
  await ensureOpenClawImage(gatewayImageName);
  const providerKeys = await getAllProviderKeys();

  for (const bot of bots) {
    const botId = String(bot.id);
    const gatewayToken = await getGatewayTokenFromContainer(botId);
    if (!gatewayToken) continue;

    const token = unsealBotToken(bot.telegramBotTokenEnc);
    if (!token) continue;

    try {
      const creditsConfig = await getModelConfigFromDB(selectedModel);
      const openclawConfig: OpenClawModelConfig = {
        apiKeyEnv: creditsConfig.apiKeyEnv,
        apiKeyValue: creditsConfig.apiKeyValue,
        modelEnv: creditsConfig.modelEnv,
        modelValue: creditsConfig.modelValue,
        agentModel: creditsConfig.modelValue,
      };

      await stopAndRemoveGateway(botId);

      const hostStateDir = path.join(process.cwd(), ".runtime", "openclaw", botId);
      await mkdir(hostStateDir, { recursive: true });

      const ramGb = bot.plan?.ramGb ?? 2;
      const vCpu = bot.plan?.vCpu ?? 2;

      await runCreditsGatewayContainer({
        imageName: gatewayImageName,
        botId,
        gatewayToken,
        telegramToken: token,
        modelConfig: openclawConfig,
        providerKeys,
        ramGb,
        vCpu,
      });
    } catch {
      // Silently skip failed restarts
    }
  }
}
