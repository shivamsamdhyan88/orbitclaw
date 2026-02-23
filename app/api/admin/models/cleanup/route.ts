import { NextResponse } from "next/server";
import { getAdminEmailFromRequest } from "@/lib/admin-guard";
import { prisma } from "@/lib/prisma";
import { ALLOWED_MODELS } from "@/lib/allowed-models";

const ALLOWED_IDS = new Set(ALLOWED_MODELS.map((m) => m.modelId.toLowerCase()));

export async function POST() {
  const email = await getAdminEmailFromRequest();
  if (!email) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const existing = await prisma.$queryRaw<{ id: string; modelId: string }[]>`
    SELECT id, "modelId" FROM "ModelCreditConfig"
  `;

  const removed: string[] = [];
  for (const row of existing) {
    if (!ALLOWED_IDS.has(row.modelId.toLowerCase())) {
      await prisma.$executeRaw`DELETE FROM "ModelCreditConfig" WHERE id = ${row.id}`;
      removed.push(row.modelId);
    }
  }

  return NextResponse.json({ ok: true, removed });
}
