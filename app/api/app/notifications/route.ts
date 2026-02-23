import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getServerSession(authOptions);
  const email = session?.user?.email;
  const rawId = (session?.user as { id?: number | string } | undefined)?.id;
  const parsed =
    typeof rawId === "number" ? rawId : typeof rawId === "string" ? parseInt(rawId, 10) : NaN;
  const id = !isNaN(parsed) && Number.isInteger(parsed) ? parsed : null;
  if (!email && id === null) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const user = await prisma.user.findUnique({
    where: id !== null ? { id } : { email: email! },
    select: { id: true },
  });
  if (!user) {
    return NextResponse.json({ error: "User not found" }, { status: 401 });
  }

  const notifications = await prisma.notification.findMany({
    orderBy: { createdAt: "desc" },
    take: 50,
    select: {
      id: true,
      title: true,
      body: true,
      createdAt: true,
      reads: {
        where: { userId: user.id },
        select: { readAt: true },
        take: 1,
      },
    },
  });

  const items = notifications.map((n) => ({
    id: n.id,
    title: n.title,
    body: n.body,
    createdAt: n.createdAt.toISOString(),
    read: n.reads.length > 0,
  }));

  return NextResponse.json({
    notifications: items,
    unreadCount: items.filter((i) => !i.read).length,
  });
}
