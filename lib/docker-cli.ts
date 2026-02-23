import { execFile } from "node:child_process";
import path from "node:path";

function execFileAsync(
  file: string,
  args: string[],
  options?: { cwd?: string; timeoutMs?: number }
) {
  return new Promise<{ stdout: string; stderr: string }>((resolve, reject) => {
    execFile(
      file,
      args,
      {
        cwd: options?.cwd,
        timeout: options?.timeoutMs,
        windowsHide: true,
        maxBuffer: 10 * 1024 * 1024,
      },
      (err, stdout, stderr) => {
        if (err) {
          const e = new Error(
            `Command failed: ${file} ${args.join(" ")}\n${stderr || stdout}`
          );
          (e as Error & { cause?: unknown }).cause = err;
          reject(e);
          return;
        }
        resolve({ stdout: String(stdout), stderr: String(stderr) });
      }
    );
  });
}

export async function dockerAvailable(): Promise<boolean> {
  try {
    await execFileAsync("docker", ["info"], { timeoutMs: 5000 });
    return true;
  } catch {
    return false;
  }
}

export async function ensureBotImage(imageName: string) {
  // If image exists, ok.
  try {
    await execFileAsync("docker", ["image", "inspect", imageName], {
      timeoutMs: 5000,
    });
    return;
  } catch {
    // build it from ./clawdbot
  }

  const cwd = process.cwd();
  const buildContext = path.join(cwd, "clawdbot");
  await execFileAsync(
    "docker",
    ["build", "-t", imageName, "."],
    { cwd: buildContext }
  );
}

export async function runBotContainer(params: {
  imageName: string;
  botId: string;
  telegramToken: string;
  selectedModel: string;
  openaiApiKey: string;
  openaiModel: string;
}) {
  const name = `clawdbot-${params.botId}`;
  const { stdout } = await execFileAsync("docker", [
    "run",
    "-d",
    "--name",
    name,
    "--restart",
    "unless-stopped",
    "--label",
    `openclaw.botId=${params.botId}`,
    "-e",
    `TELEGRAM_BOT_TOKEN=${params.telegramToken}`,
    "-e",
    `SELECTED_MODEL=${params.selectedModel}`,
    "-e",
    `OPENAI_API_KEY=${params.openaiApiKey}`,
    "-e",
    `OPENAI_MODEL=${params.openaiModel}`,
    params.imageName,
  ]);
  return stdout.trim();
}

export async function ensureOpenClawImage(imageName: string) {
  try {
    await execFileAsync("docker", ["image", "inspect", imageName], {
      timeoutMs: 5000,
    });
    return;
  } catch {
    // build from ./openclaw-gateway
  }
  const cwd = process.cwd();
  const buildContext = path.join(cwd, "openclaw-gateway");
  await execFileAsync("docker", ["build", "-t", imageName, "."], {
    cwd: buildContext,
  });
}

export async function ensureCreditsBotImage(imageName: string) {
  try {
    await execFileAsync("docker", ["image", "inspect", imageName], {
      timeoutMs: 5000,
    });
    return;
  } catch {
    // build from ./openclaw-credits-bot
  }
  const cwd = process.cwd();
  const buildContext = path.join(cwd, "openclaw-credits-bot");
  await execFileAsync("docker", ["build", "-t", imageName, "."], {
    cwd: buildContext,
  });
}

export type CreditsBotModelConfig = {
  selectedModel: string;
  apiKeyEnv: string;
  apiKeyValue: string;
  modelEnv: string;
  modelValue: string;
};

const OPENCLAW_NET_PREFIX = "openclaw-net-";

async function ensureBotNetwork(botId: string): Promise<string> {
  const netName = `${OPENCLAW_NET_PREFIX}${botId}`;
  try {
    await execFileAsync("docker", ["network", "inspect", netName], { timeoutMs: 3000 });
  } catch {
    await execFileAsync("docker", ["network", "create", netName], { timeoutMs: 5000 });
  }
  return netName;
}

/** Provider keys for Gateway (all 3 so model switch works). */
export type GatewayProviderKeys = {
  ANTHROPIC_API_KEY?: string | null;
  OPENAI_API_KEY?: string | null;
  GOOGLE_API_KEY?: string | null;
};

/** Run OpenClaw Gateway. Gateway handles Telegram directly. */
export async function runCreditsGatewayContainer(params: {
  imageName: string;
  botId: string;
  gatewayToken: string;
  telegramToken: string;
  modelConfig: OpenClawModelConfig;
  providerKeys?: GatewayProviderKeys;
  ramGb?: number;
  vCpu?: number;
}): Promise<string> {
  const name = `openclaw-gateway-${params.botId}`;
  const cwd = process.cwd();
  const hostStateDir = path.join(cwd, ".runtime", "openclaw", params.botId);
  const stateMount = `${hostStateDir}:/root/.openclaw`;
  const netName = await ensureBotNetwork(params.botId);

  const resourceArgs: string[] = [];
  if (params.ramGb != null && params.ramGb > 0) {
    resourceArgs.push("-m", `${params.ramGb}g`, "--memory-swap", `${params.ramGb}g`);
  }
  if (params.vCpu != null && params.vCpu > 0) {
    resourceArgs.push("--cpus", String(params.vCpu));
  }

  const envArgs: string[] = [
    "-e",
    `TELEGRAM_BOT_TOKEN=${params.telegramToken}`,
    "-e",
    `OPENCLAW_GATEWAY_TOKEN=${params.gatewayToken}`,
    "-e",
    `OPENCLAW_AGENT_MODEL=${params.modelConfig.agentModel}`,
    "-e",
    `${params.modelConfig.modelEnv}=${params.modelConfig.modelValue}`,
  ];

  if (params.providerKeys) {
    if (params.providerKeys.ANTHROPIC_API_KEY) {
      envArgs.push("-e", `ANTHROPIC_API_KEY=${params.providerKeys.ANTHROPIC_API_KEY}`);
    }
    if (params.providerKeys.OPENAI_API_KEY) {
      envArgs.push("-e", `OPENAI_API_KEY=${params.providerKeys.OPENAI_API_KEY}`);
    }
    if (params.providerKeys.GOOGLE_API_KEY) {
      envArgs.push("-e", `GOOGLE_API_KEY=${params.providerKeys.GOOGLE_API_KEY}`);
    }
  } else {
    envArgs.push("-e", `${params.modelConfig.apiKeyEnv}=${params.modelConfig.apiKeyValue}`);
  }

  const { stdout } = await execFileAsync("docker", [
    "run",
    "-d",
    "--name",
    name,
    "--restart",
    "unless-stopped",
    "--network",
    netName,
    "--label",
    `openclaw.botId=${params.botId}`,
    "-v",
    stateMount,
    ...resourceArgs,
    ...envArgs,
    params.imageName,
  ]);
  return stdout.trim();
}

/** Single Credits Watcher: manages usage & deduction for ALL deployments. */
const CREDITS_WATCHER_NAME = "openclaw-credits-watcher";

export async function ensureCreditsWatcherRunning(params: {
  imageName: string;
  appUrl: string;
}): Promise<void> {
  const running = await isCreditsWatcherRunning();
  if (running) return;

  const watcherSecret = process.env.CREDITS_WATCHER_SECRET;
  if (!watcherSecret) {
    throw new Error(
      "CREDITS_WATCHER_SECRET env required for single Credits Watcher. Add to .env"
    );
  }

  await ensureCreditsBotImage(params.imageName);
  await runCreditsWatcherContainer({
    imageName: params.imageName,
    appUrl: params.appUrl,
    watcherSecret,
  });
}

export async function isCreditsWatcherRunning(): Promise<boolean> {
  try {
    const { stdout } = await execFileAsync("docker", [
      "inspect",
      "--format",
      "{{.State.Running}}",
      CREDITS_WATCHER_NAME,
    ], { timeoutMs: 3000 });
    return stdout.trim() === "true";
  } catch {
    return false;
  }
}

export async function runCreditsWatcherContainer(params: {
  imageName: string;
  appUrl: string;
  watcherSecret: string;
}) {
  const cwd = process.cwd();
  const hostRuntimeDir = path.join(cwd, ".runtime");
  const runtimeMount = `${hostRuntimeDir}:/app/runtime:ro`;

  const envArgs: string[] = [
    "-e",
    `APP_URL=${params.appUrl}`,
    "-e",
    `CREDITS_WATCHER_SECRET=${params.watcherSecret}`,
    "-e",
    "RUNTIME_BASE=/app/runtime",
  ];

  const { stdout } = await execFileAsync("docker", [
    "run",
    "-d",
    "--name",
    CREDITS_WATCHER_NAME,
    "--restart",
    "unless-stopped",
    "--label",
    "openclaw.creditsWatcher=true",
    "-v",
    runtimeMount,
    ...envArgs,
    params.imageName,
  ]);
  return stdout.trim();
}

/** @deprecated Per-bot Credits Bot deprecated. Use ensureCreditsWatcherRunning. */
export async function runCreditsBotContainer(_params: {
  imageName: string;
  botId: string;
  appUrl: string;
  apiSecret: string;
  ramGb?: number;
  vCpu?: number;
}) {
  return null;
}

export type OpenClawModelConfig = {
  apiKeyEnv: string;
  apiKeyValue: string;
  modelEnv: string;
  modelValue: string;
  /** OpenClaw model ID format: provider/model-id */
  agentModel: string;
};

export async function runOpenClawContainer(params: {
  imageName: string;
  botId: string;
  telegramToken: string;
  gatewayToken: string;
  modelConfig: OpenClawModelConfig;
}) {
  const name = `openclaw-${params.botId}`;
  const cwd = process.cwd();
  const hostStateDir = path.join(cwd, ".runtime", "openclaw", params.botId);
  const stateMount = `${hostStateDir}:/root/.openclaw`;

  const envArgs: string[] = [
    "-e",
    `TELEGRAM_BOT_TOKEN=${params.telegramToken}`,
    "-e",
    `OPENCLAW_GATEWAY_TOKEN=${params.gatewayToken}`,
    "-e",
    `OPENCLAW_AGENT_MODEL=${params.modelConfig.agentModel}`,
    "-e",
    `${params.modelConfig.apiKeyEnv}=${params.modelConfig.apiKeyValue}`,
    "-e",
    `${params.modelConfig.modelEnv}=${params.modelConfig.modelValue}`,
  ];

  const { stdout } = await execFileAsync("docker", [
    "run",
    "-d",
    "--name",
    name,
    "--restart",
    "unless-stopped",
    "--label",
    `openclaw.botId=${params.botId}`,
    "-v",
    stateMount,
    ...envArgs,
    params.imageName,
  ]);
  return stdout.trim();
}

export async function stopContainer(containerId: string) {
  await execFileAsync("docker", ["stop", containerId], { timeoutMs: 15000 });
}

/** Stop Gateway container only (e.g. when balance 0). */
export async function stopGatewayContainer(botId: string) {
  const gatewayName = `openclaw-gateway-${botId}`;
  await execFileAsync("docker", ["stop", gatewayName], { timeoutMs: 15000 });
}

/** Stop both credits bot and gateway containers for a bot. */
export async function stopCreditsBotContainers(botId: string, creditsContainerId: string) {
  await execFileAsync("docker", ["stop", creditsContainerId], { timeoutMs: 15000 }).catch(() => {});
  const gatewayName = `openclaw-gateway-${botId}`;
  await execFileAsync("docker", ["stop", gatewayName], { timeoutMs: 15000 }).catch(() => {});
}

export async function startContainer(containerId: string) {
  await execFileAsync("docker", ["start", containerId], { timeoutMs: 15000 });
}

/** Start Gateway for a bot (single Credits Watcher manages all). */
export async function startGatewayContainer(botId: string) {
  const gatewayName = `openclaw-gateway-${botId}`;
  await execFileAsync("docker", ["start", gatewayName], { timeoutMs: 15000 });
}

/** Start Gateway for a bot. containerId is Gateway container ID (for start by ID). */
export async function startCreditsBotContainers(botId: string, containerId: string) {
  try {
    await execFileAsync("docker", ["start", containerId], { timeoutMs: 15000 });
  } catch {
    await startGatewayContainer(botId);
  }
}

export async function restartContainer(containerId: string) {
  await execFileAsync("docker", ["restart", containerId], { timeoutMs: 20000 });
}

export async function removeContainer(containerId: string) {
  await execFileAsync("docker", ["rm", "-f", containerId], { timeoutMs: 20000 });
}

/** Remove both credits bot and gateway containers for a bot. */
export async function removeCreditsBotContainers(botId: string, creditsContainerId: string) {
  await execFileAsync("docker", ["rm", "-f", creditsContainerId], { timeoutMs: 20000 }).catch(() => {});
  const gatewayName = `openclaw-gateway-${botId}`;
  await execFileAsync("docker", ["rm", "-f", gatewayName], { timeoutMs: 20000 }).catch(() => {});
}

/** Remove Gateway by botId. Single Credits Watcher is global, not removed. */
export async function removeCreditsBotContainersByBotId(botId: string) {
  const gatewayName = `openclaw-gateway-${botId}`;
  await execFileAsync("docker", ["rm", "-f", gatewayName], { timeoutMs: 20000 }).catch(() => {});
}

/** Remove only Credits Bot container (Gateway stays – memory safe). */
export async function removeCreditsBotContainerOnly(creditsContainerId: string) {
  await execFileAsync("docker", ["rm", "-f", creditsContainerId], { timeoutMs: 20000 }).catch(() => {});
}

/** Count running OpenClaw containers (labeled openclaw.botId). Throws if Docker unavailable. */
export async function getRunningContainersCount(): Promise<number> {
  const { stdout } = await execFileAsync("docker", [
    "ps",
    "-q",
    "--filter",
    "label=openclaw.botId",
  ], { timeoutMs: 5000 });
  const ids = stdout.trim().split(/\n/).filter(Boolean);
  return ids.length;
}

