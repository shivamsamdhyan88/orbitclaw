import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-guard";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
  await requireAdmin();
  const { searchParams } = new URL(req.url);
  const rawUserId = searchParams.get("userId");
  const userId = rawUserId ? parseInt(rawUserId, 10) : NaN;
  const ip = searchParams.get("ip")?.trim();
  const limit = Math.min(parseInt(searchParams.get("limit") ?? "50", 10) || 50, 200);

  if (!rawUserId || isNaN(userId)) {
    return NextResponse.json({ error: "userId required" }, { status: 400 });
  }

  const where: { userId: number; ip?: string } = { userId };
  if (ip) where.ip = ip;

  const history = await prisma.userLoginHistory.findMany({
    where,
    orderBy: { createdAt: "desc" },
    take: limit,
    select: {
      id: true,
      ip: true,
      userAgent: true,
      location: true,
      createdAt: true,
    },
  });

  return NextResponse.json({ history });
}
