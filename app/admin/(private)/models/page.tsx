import { requireAdmin } from "@/lib/admin-guard";
import { prisma } from "@/lib/prisma";
import { ALLOWED_MODELS } from "@/lib/allowed-models";
import { ModelsClient } from "./ModelsClient";

type ModelRow = {
  id: string;
  modelId: string;
  modelName: string;
  provider: string;
  costPer1kUsd: number;
  sellingPricePer1kUsd: number;
  costInputPer1kUsd: number;
  costOutputPer1kUsd: number;
  sellingInputPer1kUsd: number;
  sellingOutputPer1kUsd: number;
  active: boolean;
  sortOrder: number;
};

export default async function AdminModelsPage() {
  await requireAdmin();
  const models = (await prisma.$queryRaw<ModelRow[]>`SELECT id, "modelId", "modelName", provider, "costPer1kUsd", "sellingPricePer1kUsd", "costInputPer1kUsd", "costOutputPer1kUsd", "sellingInputPer1kUsd", "sellingOutputPer1kUsd", active, "sortOrder"
    FROM "ModelCreditConfig"
    ORDER BY provider ASC, "sortOrder" ASC, "modelId" ASC
  `);

  return (
    <ModelsClient
      allowedModels={ALLOWED_MODELS.map((m) => ({
        modelId: m.modelId,
        modelName: m.modelName,
        provider: m.provider,
        costInputPer1kUsd: m.costInputPer1kUsd,
        costOutputPer1kUsd: m.costOutputPer1kUsd,
      }))}
      initialModels={models.map((m) => {
        const costIn = m.costInputPer1kUsd || m.costPer1kUsd;
        const costOut = m.costOutputPer1kUsd || m.costPer1kUsd;
        const sellIn = m.sellingInputPer1kUsd || m.sellingPricePer1kUsd;
        const sellOut = m.sellingOutputPer1kUsd || m.sellingPricePer1kUsd;
        const marginIn = costIn > 0 ? ((sellIn - costIn) / costIn) * 100 : 0;
        const marginOut = costOut > 0 ? ((sellOut - costOut) / costOut) * 100 : 0;
        return {
          ...m,
          marginInputPercent: marginIn,
          marginOutputPercent: marginOut,
          creditsPer1kInput: sellIn * 1000,
          creditsPer1kOutput: sellOut * 1000,
        };
      })}
    />
  );
}
