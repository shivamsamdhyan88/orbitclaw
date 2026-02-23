import { execFile } from "node:child_process";
import path from "node:path";
import { prisma } from "@/lib/prisma";
import {
  dockerAvailable,
  ensureOpenClawImage,
  runCreditsGatewayContainer,
  startGatewayContainer,
  type OpenClawModelConfig,
} from "@/lib/docker-cli";
import { getModelConfigFromDB } from "@/lib/get-model-config";
import { unsealBotToken } from "@/lib/bot-secrets";
import { writeGatewayToken } from "@/lib/gateway-token";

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
        timeout: options?.timeoutMs ?? 15000,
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

async function isContainerRunning(containerNameOrId: string): Promise<boolean> {
  try {
    const { stdout } = await execFileAsync("docker", [
      "inspect",
      "--format",
      "{{.State.Running}}",
      containerNameOrId,
    ], { timeoutMs: 5000 });
    return stdout.trim() === "true";
  } catch {
    return false;
  }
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

/**
 * Restarts Credits Bot containers for a user when they add credits.
 * Only affects bots whose credits container is stopped (e.g. exited when credits hit 0).
 * Silently skips if Docker unavailable or container already running.
 */
export async function restartCreditsBotsForUser(userId: number): Promise<void> {
  const dockerOk = await dockerAvailable();
  if (!dockerOk) return;

  const bots = await prisma.bot.findMany({
    where: {
      ownerId: userId,
      containerId: { not: null },
    },
    select: {
      id: true,
      containerId: true,
      selectedModel: true,
      telegramBotTokenEnc: true,
      apiSecret: true,
      plan: { select: { ramGb: true, vCpu: true } },
    },
  });

  const gatewayImageName = process.env.OPENCLAW_IMAGE || "openclaw-gateway:local";
  let appUrl = (process.env.APP_URL || process.env.NEXTAUTH_URL || "http://localhost:3000").replace(/\/$/, "");
  if (/^https?:\/\/localhost(:\d+)?(\/|$)/.test(appUrl)) {
    appUrl = appUrl.replace(/^https?:\/\/localhost/, "http://host.docker.internal");
  }

  for (const bot of bots) {
    const botId = String(bot.id);
    const gatewayName = `openclaw-gateway-${botId}`;

    const gatewayRunning = await isContainerRunning(gatewayName);
    if (gatewayRunning) {
      await prisma.bot.update({
        where: { id: bot.id },
        data: { status: "running" },
      });
      continue;
    }

    try {
      const token = unsealBotToken(bot.telegramBotTokenEnc);
      if (!token) continue;

      const model = bot.selectedModel as "claude" | "gpt" | "gemini";
      const modelConfig = await getModelConfigFromDB(model);
      const openclawModelConfig: OpenClawModelConfig = {
        apiKeyEnv: modelConfig.apiKeyEnv,
        apiKeyValue: modelConfig.apiKeyValue,
        modelEnv: modelConfig.modelEnv,
        modelValue: modelConfig.modelValue,
        agentModel: modelConfig.modelValue,
      };

      const gwRunning = await isContainerRunning(gatewayName);
      let gatewayToken = gwRunning ? await getGatewayTokenFromContainer(botId) : null;

      if (!gatewayToken) {
        gatewayToken =
          typeof crypto !== "undefined" && "randomUUID" in crypto
            ? crypto.randomUUID() + "-" + crypto.randomUUID().replace(/-/g, "")
            : `${Date.now()}-${Math.random().toString(36).slice(2)}`;

        const { mkdir } = await import("node:fs/promises");
        const hostStateDir = path.join(process.cwd(), ".runtime", "openclaw", botId);
        await mkdir(hostStateDir, { recursive: true });

        await ensureOpenClawImage(gatewayImageName);
        const ramGb = bot.plan?.ramGb ?? 2;
        const vCpu = bot.plan?.vCpu ?? 2;
        const { getAllProviderKeys } = await import("@/lib/get-all-provider-keys");
        const providerKeys = await getAllProviderKeys();
        const gatewayContainerId = await runCreditsGatewayContainer({
          imageName: gatewayImageName,
          botId,
          gatewayToken,
          telegramToken: token,
          modelConfig: openclawModelConfig,
          providerKeys,
          ramGb,
          vCpu,
        });
        await writeGatewayToken(botId, gatewayToken);
        await prisma.bot.update({
          where: { id: bot.id },
          data: { containerId: gatewayContainerId, status: "running" },
        });
      } else {
        await startGatewayContainer(botId);
        await prisma.bot.update({
          where: { id: bot.id },
          data: { status: "running" },
        });
      }
    } catch {
      // Silently skip failed restarts
    }
  }
}
