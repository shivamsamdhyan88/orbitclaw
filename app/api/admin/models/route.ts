import { NextResponse } from "next/server";
import { getAdminEmailFromRequest } from "@/lib/admin-guard";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const email = await getAdminEmailFromRequest();
  if (!email) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const models = await prisma.$queryRaw<
    {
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
    }[]
  >`
    SELECT id, "modelId", "modelName", provider, "costPer1kUsd", "sellingPricePer1kUsd",
      "costInputPer1kUsd", "costOutputPer1kUsd", "sellingInputPer1kUsd", "sellingOutputPer1kUsd",
      active, "sortOrder"
    FROM "ModelCreditConfig"
    ORDER BY provider ASC, "sortOrder" ASC, "modelId" ASC
  `;

  return NextResponse.json({
    models: models.map((m) => {
      const costIn = m.costInputPer1kUsd || m.costPer1kUsd;
      const costOut = m.costOutputPer1kUsd || m.costPer1kUsd;
      const sellIn = m.sellingInputPer1kUsd || m.sellingPricePer1kUsd;
      const sellOut = m.sellingOutputPer1kUsd || m.sellingPricePer1kUsd;
      const marginIn = costIn > 0 ? ((sellIn - costIn) / costIn) * 100 : 0;
      const marginOut = costOut > 0 ? ((sellOut - costOut) / costOut) * 100 : 0;
      const creditsIn = sellIn * 1000;
      const creditsOut = sellOut * 1000;
      return {
        ...m,
        marginInputPercent: marginIn,
        marginOutputPercent: marginOut,
        creditsPer1kInput: creditsIn,
        creditsPer1kOutput: creditsOut,
      };
    }),
  });
}

export async function POST(req: Request) {
  const email = await getAdminEmailFromRequest();
  if (!email) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = (await req.json().catch(() => null)) as {
    modelId?: string;
    modelName?: string;
    provider?: string;
    costPer1kUsd?: number;
    sellingPricePer1kUsd?: number;
    costInputPer1kUsd?: number;
    costOutputPer1kUsd?: number;
    sellingInputPer1kUsd?: number;
    sellingOutputPer1kUsd?: number;
  } | null;

  if (!body?.modelId?.trim() || !body?.modelName?.trim() || !body?.provider?.trim()) {
    return NextResponse.json({ error: "modelId, modelName, provider required" }, { status: 400 });
  }

  const costIn = typeof body.costInputPer1kUsd === "number" ? body.costInputPer1kUsd : (typeof body.costPer1kUsd === "number" ? body.costPer1kUsd : 0);
  const costOut = typeof body.costOutputPer1kUsd === "number" ? body.costOutputPer1kUsd : (typeof body.costPer1kUsd === "number" ? body.costPer1kUsd : 0);
  const sellIn = typeof body.sellingInputPer1kUsd === "number" ? body.sellingInputPer1kUsd : (typeof body.sellingPricePer1kUsd === "number" ? body.sellingPricePer1kUsd : 0);
  const sellOut = typeof body.sellingOutputPer1kUsd === "number" ? body.sellingOutputPer1kUsd : (typeof body.sellingPricePer1kUsd === "number" ? body.sellingPricePer1kUsd : 0);
  const modelId = body.modelId.trim().toLowerCase();
  const modelName = body.modelName.trim();
  const provider = body.provider.trim().toLowerCase();

  await prisma.$executeRaw`
    INSERT INTO "ModelCreditConfig" (id, "modelId", "modelName", provider, "costPer1kUsd", "sellingPricePer1kUsd", "costInputPer1kUsd", "costOutputPer1kUsd", "sellingInputPer1kUsd", "sellingOutputPer1kUsd", active, "sortOrder", "createdAt", "updatedAt")
    VALUES (gen_random_uuid()::text, ${modelId}, ${modelName}, ${provider}, ${costIn}, ${sellIn}, ${costIn}, ${costOut}, ${sellIn}, ${sellOut}, true, 0, NOW(), NOW())
    ON CONFLICT ("modelId") DO UPDATE SET
      "modelName" = EXCLUDED."modelName",
      provider = EXCLUDED.provider,
      "costPer1kUsd" = EXCLUDED."costPer1kUsd",
      "sellingPricePer1kUsd" = EXCLUDED."sellingPricePer1kUsd",
      "costInputPer1kUsd" = EXCLUDED."costInputPer1kUsd",
      "costOutputPer1kUsd" = EXCLUDED."costOutputPer1kUsd",
      "sellingInputPer1kUsd" = EXCLUDED."sellingInputPer1kUsd",
      "sellingOutputPer1kUsd" = EXCLUDED."sellingOutputPer1kUsd",
      "updatedAt" = NOW()
  `;

  const [model] = await prisma.$queryRaw<
    { id: string; modelId: string; modelName: string; provider: string; costPer1kUsd: number; sellingPricePer1kUsd: number; costInputPer1kUsd: number; costOutputPer1kUsd: number; sellingInputPer1kUsd: number; sellingOutputPer1kUsd: number; active: boolean }[]
  >`SELECT id, "modelId", "modelName", provider, "costPer1kUsd", "sellingPricePer1kUsd", "costInputPer1kUsd", "costOutputPer1kUsd", "sellingInputPer1kUsd", "sellingOutputPer1kUsd", active FROM "ModelCreditConfig" WHERE "modelId" = ${modelId}`;

  const m = model ?? { id: "", modelId, modelName, provider, costPer1kUsd: costIn, sellingPricePer1kUsd: sellIn, costInputPer1kUsd: costIn, costOutputPer1kUsd: costOut, sellingInputPer1kUsd: sellIn, sellingOutputPer1kUsd: sellOut, active: true };
  const marginIn = m.costInputPer1kUsd > 0 ? ((m.sellingInputPer1kUsd - m.costInputPer1kUsd) / m.costInputPer1kUsd) * 100 : 0;
  const marginOut = m.costOutputPer1kUsd > 0 ? ((m.sellingOutputPer1kUsd - m.costOutputPer1kUsd) / m.costOutputPer1kUsd) * 100 : 0;
  return NextResponse.json({
    model: {
      ...m,
      marginInputPercent: marginIn,
      marginOutputPercent: marginOut,
      creditsPer1kInput: m.sellingInputPer1kUsd * 1000,
      creditsPer1kOutput: m.sellingOutputPer1kUsd * 1000,
    },
  });
}
