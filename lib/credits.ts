/** 1 USD = 1000 credits */
export const CREDITS_PER_USD = 1000;

export function creditsToUsd(credits: number): number {
  return credits / CREDITS_PER_USD;
}

export function usdToCredits(usd: number): number {
  return Math.round(usd * CREDITS_PER_USD);
}

export function centsToCredits(cents: number): number {
  return Math.round((cents / 100) * CREDITS_PER_USD);
}

/**
 * Calculate credits to deduct from token usage.
 * sellingInputPer1kUsd/sellingOutputPer1kUsd = your API price per 1K tokens (USD).
 * Credits = (tokens/1000) * pricePer1k * 1000 = tokens * pricePer1k.
 */
export function tokensToCredits(
  inputTokens: number,
  outputTokens: number,
  sellingInputPer1kUsd: number,
  sellingOutputPer1kUsd: number
): number {
  const inputCredits = (inputTokens / 1000) * sellingInputPer1kUsd * CREDITS_PER_USD;
  const outputCredits = (outputTokens / 1000) * sellingOutputPer1kUsd * CREDITS_PER_USD;
  return Math.ceil(inputCredits + outputCredits);
}
