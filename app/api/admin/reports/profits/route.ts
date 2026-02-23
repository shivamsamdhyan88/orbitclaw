import { NextResponse } from "next/server";
import { getAdminEmailFromRequest } from "@/lib/admin-guard";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const email = await getAdminEmailFromRequest();
  if (!email) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const range = searchParams.get("range") || "month";

  const now = new Date();
  const start = new Date(now);
  if (range === "year") {
    start.setFullYear(start.getFullYear() - 1);
  } else {
    start.setMonth(start.getMonth() - 1);
  }
  start.setHours(0, 0, 0, 0);

  const [invoices, billings, plans] = await Promise.all([
    prisma.invoice.findMany({
      where: { status: "paid", createdAt: { gte: start } },
      select: { amountCents: true, description: true, pendingDeploymentId: true, createdAt: true },
    }),
    prisma.billing.findMany({
      where: { status: { in: ["paid", "trial"] } },
      select: { monthlyAmountCents: true, userId: true },
    }),
    prisma.plan.findMany({ select: { id: true, name: true, slug: true, priceUsd: true, aiCredits: true, serverCostUsd: true } }),
  ]);

  // Credits revenue (from credit pack purchases)
  let creditsRevenue = 0;
  for (const inv of invoices) {
    if (inv.pendingDeploymentId) continue;
    if (inv.description?.toLowerCase().includes("credits")) {
      creditsRevenue += inv.amountCents / 100;
    }
  }

  // Subscription revenue (from deployment invoices - plan purchase)
  let subscriptionRevenue = 0;
  const subInvoices = invoices.filter((i) => i.pendingDeploymentId);
  for (const inv of subInvoices) {
    subscriptionRevenue += inv.amountCents / 100;
  }

  // Also add MRR from active billings (recurring)
  const mrrUsd = billings.reduce((s, b) => s + (b.monthlyAmountCents || 0) / 100, 0);

  // Subscription costs: need to know which plan each billing user has
  const users = await prisma.user.findMany({
    where: { id: { in: billings.map((b) => b.userId) } },
    select: { id: true, plan: true },
  });
  const userPlan = Object.fromEntries(users.map((u) => [u.id, u.plan]));

  let subscriptionCost = 0;
  for (const b of billings) {
    const planSlug = userPlan[b.userId] || "starter";
    const plan = plans.find((p) => p.slug === planSlug);
    if (plan) {
      // aiCredits cost: 1 USD = 1000 credits
      const freeCost = ((plan.aiCredits ?? 0) / 1000);
      const serverCost = plan.serverCostUsd ?? 0;
      subscriptionCost += freeCost + serverCost;
    }
  }

  // Credits cost: approximate from margin (we don't have per-transaction cost easily)
  // For now assume 60% margin on credits = 40% cost
  const creditsCost = creditsRevenue * 0.4; // rough estimate

  const totalRevenue = creditsRevenue + subscriptionRevenue + mrrUsd;
  const totalCost = creditsCost + subscriptionCost;
  const totalProfit = totalRevenue - totalCost;

  return NextResponse.json({
    creditsRevenue,
    subscriptionRevenue,
    mrrUsd,
    totalRevenue,
    creditsCost,
    subscriptionCost,
    totalCost,
    totalProfit,
    profitMargin: totalRevenue > 0 ? (totalProfit / totalRevenue) * 100 : 0,
  });
}
