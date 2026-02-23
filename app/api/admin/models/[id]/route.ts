import { NextResponse } from "next/server";
import { getAdminEmailFromRequest } from "@/lib/admin-guard";
import { prisma } from "@/lib/prisma";

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const email = await getAdminEmailFromRequest();
  if (!email) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const body = (await req.json().catch(() => null)) as {
    modelName?: string;
    provider?: string;
    costPer1kUsd?: number;
    sellingPricePer1kUsd?: number;
    costInputPer1kUsd?: number;
    costOutputPer1kUsd?: number;
    sellingInputPer1kUsd?: number;
    sellingOutputPer1kUsd?: number;
    active?: boolean;
  } | null;

  if (!body) return NextResponse.json({ error: "Invalid body" }, { status: 400 });

  const updates: string[] = [];
  const values: unknown[] = [];
  let pos = 1;
  if (body.modelName !== undefined) {
    updates.push(`"modelName" = $${pos++}`);
    values.push(String(body.modelName).trim());
  }
  if (body.provider !== undefined) {
    updates.push(`provider = $${pos++}`);
    values.push(String(body.provider).trim().toLowerCase());
  }
  if (typeof body.costPer1kUsd === "number") {
    updates.push(`"costPer1kUsd" = $${pos++}`);
    values.push(body.costPer1kUsd);
  }
  if (typeof body.sellingPricePer1kUsd === "number") {
    updates.push(`"sellingPricePer1kUsd" = $${pos++}`);
    values.push(body.sellingPricePer1kUsd);
  }
  if (typeof body.costInputPer1kUsd === "number") {
    updates.push(`"costInputPer1kUsd" = $${pos++}`);
    values.push(body.costInputPer1kUsd);
  }
  if (typeof body.costOutputPer1kUsd === "number") {
    updates.push(`"costOutputPer1kUsd" = $${pos++}`);
    values.push(body.costOutputPer1kUsd);
  }
  if (typeof body.sellingInputPer1kUsd === "number") {
    updates.push(`"sellingInputPer1kUsd" = $${pos++}`);
    values.push(body.sellingInputPer1kUsd);
  }
  if (typeof body.sellingOutputPer1kUsd === "number") {
    updates.push(`"sellingOutputPer1kUsd" = $${pos++}`);
    values.push(body.sellingOutputPer1kUsd);
  }
  if (typeof body.active === "boolean") {
    updates.push(`active = $${pos++}`);
    values.push(body.active);
  }

  if (updates.length > 0) {
    updates.push(`"updatedAt" = NOW()`);
    await prisma.$executeRawUnsafe(
      `UPDATE "ModelCreditConfig" SET ${updates.join(", ")} WHERE id = $${pos}`,
      ...values,
      id
    );
  }

  const [model] = await prisma.$queryRaw<
    { id: string; modelId: string; modelName: string; provider: string; costPer1kUsd: number; sellingPricePer1kUsd: number; costInputPer1kUsd: number; costOutputPer1kUsd: number; sellingInputPer1kUsd: number; sellingOutputPer1kUsd: number; active: boolean }[]
  >`SELECT id, "modelId", "modelName", provider, "costPer1kUsd", "sellingPricePer1kUsd", "costInputPer1kUsd", "costOutputPer1kUsd", "sellingInputPer1kUsd", "sellingOutputPer1kUsd", active FROM "ModelCreditConfig" WHERE id = ${id}`;

  const m = model ?? { id, modelId: "", modelName: "", provider: "", costPer1kUsd: 0, sellingPricePer1kUsd: 0, costInputPer1kUsd: 0, costOutputPer1kUsd: 0, sellingInputPer1kUsd: 0, sellingOutputPer1kUsd: 0, active: true };
  const costIn = m.costInputPer1kUsd || m.costPer1kUsd;
  const costOut = m.costOutputPer1kUsd || m.costPer1kUsd;
  const sellIn = m.sellingInputPer1kUsd || m.sellingPricePer1kUsd;
  const sellOut = m.sellingOutputPer1kUsd || m.sellingPricePer1kUsd;
  const marginIn = costIn > 0 ? ((sellIn - costIn) / costIn) * 100 : 0;
  const marginOut = costOut > 0 ? ((sellOut - costOut) / costOut) * 100 : 0;
  return NextResponse.json({
    model: {
      ...m,
      marginInputPercent: marginIn,
      marginOutputPercent: marginOut,
      creditsPer1kInput: sellIn * 1000,
      creditsPer1kOutput: sellOut * 1000,
    },
  });
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const email = await getAdminEmailFromRequest();
  if (!email) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  await prisma.$executeRaw`DELETE FROM "ModelCreditConfig" WHERE id = ${id}`;
  return NextResponse.json({ ok: true });
}
