import { NextResponse } from "next/server";
import { getAdminEmailFromRequest } from "@/lib/admin-guard";
import { prisma } from "@/lib/prisma";
import { getRunningContainersCount } from "@/lib/docker-cli";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET() {
  const email = await getAdminEmailFromRequest();
  if (!email) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const now = new Date();
  const startOfDay = new Date(now);
  startOfDay.setHours(0, 0, 0, 0);

  const [
    totalUsers,
    signupsToday,
    activeDeployments,
    tokensAgg,
    creditsSold,
    activeSubscriptions,
    mrrCents,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.user.count({ where: { createdAt: { gte: startOfDay } } }),
    prisma.bot.count({ where: { status: "running" } }),
    prisma.aICreditUsage.aggregate({
      _sum: { tokensUsed: true, costCents: true },
    }),
    prisma.invoice.aggregate({
      where: { status: "paid" },
      _sum: { amountCents: true },
    }),
    prisma.billing.count({ where: { status: { in: ["paid", "trial"] } } }),
    prisma.billing.aggregate({
      where: { status: "paid" },
      _sum: { monthlyAmountCents: true },
    }),
  ]);

  let runningContainers: number;
  try {
    runningContainers = await getRunningContainersCount();
  } catch {
    runningContainers = await prisma.bot.count({
      where: { status: "running", containerId: { not: null } },
    });
  }

  return NextResponse.json(
    {
      totalUsers,
      signupsToday,
      activeDeployments,
      runningContainers,
      totalTokensUsed: tokensAgg._sum.tokensUsed ?? 0,
      totalCreditsSoldCents: creditsSold._sum.amountCents ?? 0,
      activeSubscriptions,
      mrrCents: mrrCents._sum.monthlyAmountCents ?? 0,
    },
    {
      headers: {
        "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
        Pragma: "no-cache",
      },
    }
  );
}
