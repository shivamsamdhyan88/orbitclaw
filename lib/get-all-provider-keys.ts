import { prisma } from "@/lib/prisma";

function decodeApiKey(apiKeyEnc: string | null): string | null {
  if (!apiKeyEnc?.trim()) return null;
  try {
    const decoded = Buffer.from(apiKeyEnc, "base64").toString("utf8");
    return decoded.trim() || null;
  } catch {
    return null;
  }
}

export type ProviderKeys = {
  ANTHROPIC_API_KEY: string | null;
  OPENAI_API_KEY: string | null;
  GOOGLE_API_KEY: string | null;
};

/**
 * Fetch all provider API keys from AIProvider DB.
 * Returns null for providers without keys (Admin hasn't set them).
 */
export async function getAllProviderKeys(): Promise<ProviderKeys> {
  const providers = await prisma.aIProvider.findMany({
    where: { provider: { in: ["anthropic", "openai", "google"] } },
    select: { provider: true, apiKeyEnc: true },
  });

  const keys: ProviderKeys = {
    ANTHROPIC_API_KEY: null,
    OPENAI_API_KEY: null,
    GOOGLE_API_KEY: null,
  };

  for (const p of providers) {
    const key = decodeApiKey(p.apiKeyEnc);
    if (p.provider === "anthropic") keys.ANTHROPIC_API_KEY = key;
    if (p.provider === "openai") keys.OPENAI_API_KEY = key;
    if (p.provider === "google") keys.GOOGLE_API_KEY = key;
  }

  return keys;
}
