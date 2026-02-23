import { prisma } from "@/lib/prisma";
import type { CreditsBotModelConfig } from "@/lib/docker-cli";

const MODEL_TO_PROVIDER = {
  claude: "anthropic",
  gpt: "openai",
  gemini: "google",
} as const;

const DEFAULT_MODELS = {
  claude: "anthropic/claude-opus-4-6",
  gpt: "openai/gpt-4.1-mini",
  gemini: "google/gemini-2.0-flash",
} as const;

const PROVIDER_CONFIG = {
  claude: {
    apiKeyEnv: "ANTHROPIC_API_KEY",
    modelEnv: "ANTHROPIC_MODEL",
    prefix: "anthropic/",
  },
  gpt: {
    apiKeyEnv: "OPENAI_API_KEY",
    modelEnv: "OPENAI_MODEL",
    prefix: "openai/",
  },
  gemini: {
    apiKeyEnv: "GOOGLE_API_KEY",
    modelEnv: "GOOGLE_MODEL",
    prefix: "google/",
  },
} as const;

function decodeApiKey(apiKeyEnc: string | null): string | null {
  if (!apiKeyEnc?.trim()) return null;
  try {
    const decoded = Buffer.from(apiKeyEnc, "base64").toString("utf8");
    return decoded.trim() || null;
  } catch {
    return null;
  }
}

function getEnvFallback(
  selectedModel: "claude" | "gpt" | "gemini"
): { apiKey: string; model: string } | null {
  switch (selectedModel) {
    case "claude": {
      const apiKey = (process.env.CLAUDE_API_KEY || "").trim();
      const model = (process.env.CLAUDE_MODEL || DEFAULT_MODELS.claude).trim();
      return apiKey ? { apiKey, model } : null;
    }
    case "gpt": {
      const apiKey = (process.env.OPENAI_API_KEY || "").trim();
      const model = (process.env.OPENAI_MODEL || DEFAULT_MODELS.gpt).trim();
      return apiKey ? { apiKey, model } : null;
    }
    case "gemini": {
      const apiKey = (process.env.GEMINI_API_KEY || "").trim();
      const model = (process.env.GEMINI_MODEL || DEFAULT_MODELS.gemini).trim();
      return apiKey ? { apiKey, model } : null;
    }
    default:
      return null;
  }
}

function normalizeModel(
  model: string,
  prefix: string
): string {
  const trimmed = model.trim();
  return trimmed.startsWith(prefix) ? trimmed : `${prefix}${trimmed}`;
}

/**
 * Fetches model config (API key + model) from AIProvider DB.
 * Falls back to process.env if DB has no key.
 */
export async function getModelConfigFromDB(
  selectedModel: "claude" | "gpt" | "gemini"
): Promise<CreditsBotModelConfig> {
  const provider = MODEL_TO_PROVIDER[selectedModel];
  const cfg = PROVIDER_CONFIG[selectedModel];
  const defaultModel = DEFAULT_MODELS[selectedModel];

  const aiProvider = await prisma.aIProvider.findUnique({
    where: { provider },
    select: { apiKeyEnc: true, modelDefault: true },
  });

  let apiKey: string | null = null;
  let modelValue: string = defaultModel;

  if (aiProvider?.apiKeyEnc) {
    apiKey = decodeApiKey(aiProvider.apiKeyEnc);
    modelValue = aiProvider.modelDefault?.trim()
      ? normalizeModel(aiProvider.modelDefault, cfg.prefix)
      : defaultModel;
  }

  if (!apiKey) {
    const fallback = getEnvFallback(selectedModel);
    if (fallback) {
      apiKey = fallback.apiKey;
      modelValue = normalizeModel(fallback.model, cfg.prefix);
    }
  }

  if (!apiKey) {
    const envKey =
      selectedModel === "claude"
        ? "CLAUDE_API_KEY"
        : selectedModel === "gpt"
          ? "OPENAI_API_KEY"
          : "GEMINI_API_KEY";
    throw new Error(
      `Missing API key for ${selectedModel}. Set it in Admin Panel (Settings → Providers) or add ${envKey} to .env`
    );
  }

  return {
    selectedModel,
    apiKeyEnv: cfg.apiKeyEnv,
    apiKeyValue: apiKey,
    modelEnv: cfg.modelEnv,
    modelValue,
  };
}
