import { NextResponse } from "next/server";
import { getAdminEmailFromRequest } from "@/lib/admin-guard";
import { prisma } from "@/lib/prisma";
import { ALLOWED_MODELS, withMargin } from "@/lib/allowed-models";

export async function POST() {
  const email = await getAdminEmailFromRequest();
  if (!email) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const existing = await prisma.$queryRaw<{ modelId: string }[]>`
    SELECT "modelId" FROM "ModelCreditConfig"
  `;
  const existingIds = new Set(existing.map((r) => r.modelId.toLowerCase()));

  const added: string[] = [];
  for (const m of ALLOWED_MODELS) {
    const id = m.modelId.toLowerCase();
    if (existingIds.has(id)) continue;

    const { sellIn, sellOut } = withMargin(m.costInputPer1kUsd, m.costOutputPer1kUsd, 30);

    await prisma.$executeRaw`
      INSERT INTO "ModelCreditConfig" (id, "modelId", "modelName", provider, "costPer1kUsd", "sellingPricePer1kUsd", "costInputPer1kUsd", "costOutputPer1kUsd", "sellingInputPer1kUsd", "sellingOutputPer1kUsd", active, "sortOrder", "createdAt", "updatedAt")
      VALUES (gen_random_uuid()::text, ${id}, ${m.modelName}, ${m.provider}, ${m.costInputPer1kUsd}, ${sellIn}, ${m.costInputPer1kUsd}, ${m.costOutputPer1kUsd}, ${sellIn}, ${sellOut}, true, 0, NOW(), NOW())
    `;
    added.push(m.modelId);
  }

  return NextResponse.json({ ok: true, added });
}
