/**
 * Fetch account balance from AI provider APIs.
 * OpenAI: credit_grants (works with API key)
 * Anthropic: requires Admin API key (sk-ant-admin...) - regular keys won't work
 * Google: no public balance API
 */

function decodeApiKey(apiKeyEnc: string | null): string | null {
  if (!apiKeyEnc?.trim()) return null;
  try {
    const decoded = Buffer.from(apiKeyEnc, "base64").toString("utf8");
    return decoded.trim() || null;
  } catch {
    return null;
  }
}

export async function fetchOpenAIBalance(apiKeyEnc: string | null): Promise<{ balance: number | null; error?: string }> {
  const key = decodeApiKey(apiKeyEnc);
  if (!key) return { balance: null, error: "Invalid key" };
  try {
    const res = await fetch("https://api.openai.com/dashboard/billing/credit_grants", {
      headers: { Authorization: `Bearer ${key}` },
    });
    if (!res.ok) {
      const err = (await res.json().catch(() => ({}))) as { error?: { message?: string } };
      return {
        balance: null,
        error: err?.error?.message || `OpenAI API ${res.status}. Try platform.openai.com/account/billing`,
      };
    }
    const data = (await res.json()) as { total_available?: number };
    return { balance: typeof data.total_available === "number" ? data.total_available : null };
  } catch (e) {
    return { balance: null, error: "Network error" };
  }
}

export type FetchBalanceResult = { balanceUsd: number | null; error?: string };

export async function fetchProviderBalance(
  provider: string,
  apiKeyEnc: string | null
): Promise<FetchBalanceResult> {
  if (!apiKeyEnc?.trim()) {
    return { balanceUsd: null, error: "No API key" };
  }

  const key = decodeApiKey(apiKeyEnc);
  if (!key) return { balanceUsd: null, error: "Invalid key" };

  switch (provider) {
    case "openai": {
      const { balance, error } = await fetchOpenAIBalance(apiKeyEnc);
      return { balanceUsd: balance, error };
    }
    case "anthropic": {
      // Anthropic has no balance API. Admin key gives usage/cost (spend), not credits.
      // Regular key (sk-ant-api03...): balance API doesn't exist for it.
      return {
        balanceUsd: null,
        error: "Anthropic doesn't expose balance via API. Use console.anthropic.com/settings/billing",
      };
    }
    case "google": {
      return { balanceUsd: null, error: "Google AI has no balance API. Check aistudio.google.com" };
    }
    default:
      return { balanceUsd: null };
  }
}
