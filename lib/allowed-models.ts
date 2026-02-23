/**
 * Allowed models for OpenClaw Gateway (from start.sh config).
 * Admin can add from this list only.
 */
export const ALLOWED_MODELS = [
  {
    modelId: "claude-opus-4-6",
    modelName: "Claude Opus 4.6",
    provider: "anthropic",
    costInputPer1kUsd: 0.005,
    costOutputPer1kUsd: 0.025,
  },
  {
    modelId: "claude-sonnet-4-5",
    modelName: "Claude Sonnet 4.5",
    provider: "anthropic",
    costInputPer1kUsd: 0.003,
    costOutputPer1kUsd: 0.015,
  },
  {
    modelId: "gpt-4.1-mini",
    modelName: "GPT-4.1 Mini",
    provider: "openai",
    costInputPer1kUsd: 0.00015,
    costOutputPer1kUsd: 0.0006,
  },
  {
    modelId: "gpt-4o-mini",
    modelName: "GPT-4o Mini",
    provider: "openai",
    costInputPer1kUsd: 0.00015,
    costOutputPer1kUsd: 0.0006,
  },
  {
    modelId: "gemini-2.0-flash",
    modelName: "Gemini 2.0 Flash",
    provider: "google",
    costInputPer1kUsd: 0.0001,
    costOutputPer1kUsd: 0.0004,
  },
] as const;

export type AllowedModel = (typeof ALLOWED_MODELS)[number];

/** Apply 30% margin to cost. */
export function withMargin(
  costIn: number,
  costOut: number,
  marginPercent = 30
): { sellIn: number; sellOut: number } {
  const factor = 1 + marginPercent / 100;
  return {
    sellIn: Math.round(costIn * factor * 1000000) / 1000000,
    sellOut: Math.round(costOut * factor * 1000000) / 1000000,
  };
}
