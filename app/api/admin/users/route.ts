import { NextResponse } from "next/server";
import { getAdminEmailFromRequest } from "@/lib/admin-guard";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
  const email = await getAdminEmailFromRequest();
  if (!email) {
    return NextResponse.json({ error: "Unauthorized", users: [] }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q")?.trim() || "";
  const limit = Math.min(parseInt(searchParams.get("limit") ?? "500", 10) || 500, 1000);
  const sort = searchParams.get("sort") || "createdAt";
  const order = searchParams.get("order") === "asc" ? "asc" : "desc";
  const statusFilter = searchParams.get("status")?.split(",").filter(Boolean) || [];
  const planFilter = searchParams.get("plan")?.split(",").filter(Boolean) || [];

  const where: Record<string, unknown> = {};
  if (q) {
    where.OR = [
      { email: { contains: q, mode: "insensitive" as const } },
      { name: { contains: q, mode: "insensitive" as const } },
      ...(/\d+/.test(q) ? [{ id: parseInt(q, 10) }] : []),
    ];
  }
  if (statusFilter.length > 0) {
    where.status = { in: statusFilter };
  }
  if (planFilter.length > 0) {
    where.plan = { in: planFilter };
  }

  let orderBy: Record<string, "asc" | "desc"> | { aiCredits: { balanceCents: "asc" | "desc" } } = {};
  if (sort === "lastLoginAt") orderBy = { lastLoginAt: order };
  else if (sort === "creditsCents") orderBy = { aiCredits: { balanceCents: order } };
  else if (sort === "status") orderBy = { status: order };
  else orderBy = { createdAt: order };

  try {
    const baseWhere = { ...where };
    delete (baseWhere as Record<string, unknown>).status;
    delete (baseWhere as Record<string, unknown>).plan;

    const [rows, statusCounts, planCounts] = await Promise.all([
      prisma.user.findMany({
        where,
        orderBy,
        take: limit,
        include: {
          aiCredits: { select: { balanceCents: true } },
          _count: { select: { bots: true } },
          bots: {
            where: { status: "running" },
            select: { id: true },
          },
        },
      }),
      prisma.user.groupBy({
        by: ["status"],
        where: baseWhere,
        _count: { id: true },
      }),
      prisma.user.groupBy({
        by: ["plan"],
        where: baseWhere,
        _count: { id: true },
      }),
    ]);

    const users = rows.map((u) => ({
      id: u.id,
      name: u.name ?? null,
      email: u.email ?? null,
      plan: u.plan,
      status: u.status,
      createdAt: u.createdAt.toISOString(),
      lastLoginAt: u.lastLoginAt?.toISOString() ?? null,
      creditsCents: u.aiCredits?.balanceCents ? Math.round((u.aiCredits.balanceCents / 100) * 1000) : 0,
      activeDeployments: u.bots.length,
    }));

    const statusCountMap = statusCounts.reduce((acc, r) => {
      acc[r.status] = r._count.id;
      return acc;
    }, {} as Record<string, number>);
    const planCountMap = planCounts.reduce((acc, r) => {
      acc[r.plan] = r._count.id;
      return acc;
    }, {} as Record<string, number>);

    return NextResponse.json({ users, statusCounts: statusCountMap, planCounts: planCountMap });
  } catch (err) {
    console.error("[admin/users] Error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Database error", users: [] },
      { status: 500 }
    );
  }
}
