import { NextResponse } from "next/server";
import { getAdminEmailFromRequest } from "@/lib/admin-guard";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

function inferType(inv: { description: string | null; pendingDeploymentId: string | null }) {
  if (inv.pendingDeploymentId) return "deployment";
  if (inv.description?.toLowerCase().includes("credits")) return "credits";
  return "other";
}

export async function GET(req: Request) {
  const email = await getAdminEmailFromRequest();
  if (!email) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const range = searchParams.get("range") || "month"; // month | year

  const now = new Date();
  const start = new Date(now);
  if (range === "year") {
    start.setFullYear(start.getFullYear() - 1);
  } else {
    start.setMonth(start.getMonth() - 1);
  }
  start.setHours(0, 0, 0, 0);

  const invoices = await prisma.invoice.findMany({
    where: {
      status: "paid",
      createdAt: { gte: start },
    },
    select: {
      amountCents: true,
      description: true,
      pendingDeploymentId: true,
      createdAt: true,
    },
    orderBy: { createdAt: "asc" },
  });

  // Daily aggregation for chart
  const byDate: Record<string, { credits: number; deployment: number; total: number }> = {};
  for (const inv of invoices) {
    const day = inv.createdAt.toISOString().slice(0, 10);
    if (!byDate[day]) byDate[day] = { credits: 0, deployment: 0, total: 0 };
    const type = inferType(inv);
    const usd = inv.amountCents / 100;
    byDate[day].total += usd;
    if (type === "credits") byDate[day].credits += usd;
    else if (type === "deployment") byDate[day].deployment += usd;
  }

  const chartData = Object.entries(byDate)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, v]) => ({ date, ...v }));

  // By type for table
  const byType: Record<string, { amount: number; count: number }> = {};
  for (const inv of invoices) {
    const type = inferType(inv);
    if (!byType[type]) byType[type] = { amount: 0, count: 0 };
    byType[type].amount += inv.amountCents / 100;
    byType[type].count += 1;
  }

  const tableData = Object.entries(byType).map(([method, v]) => ({
    method: typeLabel(method),
    amount: v.amount,
    count: v.count,
    average: v.count > 0 ? v.amount / v.count : 0,
  }));

  const totalAmount = invoices.reduce((s, i) => s + i.amountCents / 100, 0);
  const totalCount = invoices.length;

  // Month-day grid for table: grid[monthIndex][day] = amount (month 0-11, day 1-31)
  const grid: number[][] = Array.from({ length: 12 }, () => Array(31).fill(0));
  for (const inv of invoices) {
    const d = inv.createdAt;
    const monthIdx = d.getMonth();
    const day = d.getDate();
    if (day >= 1 && day <= 31) {
      grid[monthIdx][day - 1] += inv.amountCents / 100;
    }
  }

  return NextResponse.json({
    chartData,
    tableData,
    gridData: grid,
    totalAmount,
    totalCount,
    totalAverage: totalCount > 0 ? totalAmount / totalCount : 0,
  });
}

function typeLabel(t: string) {
  if (t === "credits") return "AI Credits";
  if (t === "deployment") return "Subscription / Plan";
  return t;
}
