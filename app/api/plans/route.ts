import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const plans = await prisma.plan.findMany({
    where: { active: true },
    orderBy: [{ sortOrder: "asc" }, { priceUsd: "asc" }],
    select: {
      id: true,
      name: true,
      slug: true,
      priceUsd: true,
      interval: true,
    },
  });
  const defaultPlan =
    plans.find((p) => (p.priceUsd ?? 0) > 0) ?? plans[0];
  return NextResponse.json({
    plans,
    defaultPlanId: defaultPlan?.id ?? null,
  });
}
