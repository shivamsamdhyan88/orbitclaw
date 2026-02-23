import { prisma } from "@/lib/prisma";
import { tokensToCredits } from "@/lib/credits";

/**
 * Calculate credits to deduct from token usage.
 * Uses ModelCreditConfig if available, else fallback pricing.
 * Returns { credits, usedFallback } for logging.
 */
export async function calculateCreditsForUsage(
  modelId: string,
  inputTokens: number,
  outputTokens: number
): Promise<{ credits: number; usedFallback: boolean }> {
  const modelIdAlt = modelId.includes("/") ? modelId.split("/")[1] : null;
  const config = await prisma.modelCreditConfig.findFirst({
    where: {
      active: true,
      OR: [{ modelId }, ...(modelIdAlt ? [{ modelId: modelIdAlt }] : [])],
    },
    select: {
      modelId: true,
      sellingInputPer1kUsd: true,
      sellingOutputPer1kUsd: true,
      costPer1kUsd: true,
      sellingPricePer1kUsd: true,
    },
  });

  if (config) {
    const si = config.sellingInputPer1kUsd ?? 0;
    const so = config.sellingOutputPer1kUsd ?? 0;
    if (si > 0 || so > 0) {
      return {
        credits: tokensToCredits(inputTokens, outputTokens, si, so),
        usedFallback: false,
      };
    }
    const fallback = config.sellingPricePer1kUsd ?? config.costPer1kUsd ?? 0;
    return {
      credits: tokensToCredits(inputTokens, outputTokens, fallback, fallback),
      usedFallback: false,
    };
  }

  // Fallback: $0.003/1k input, $0.015/1k output
  return {
    credits: tokensToCredits(inputTokens, outputTokens, 0.003, 0.015),
    usedFallback: true,
  };
}
