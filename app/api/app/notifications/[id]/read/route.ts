import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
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

  const { id: notificationId } = await params;

  await prisma.notificationRead.upsert({
    where: {
      userId_notificationId: { userId: user.id, notificationId },
    },
    create: {
      userId: user.id,
      notificationId,
    },
    update: {},
  });

  return NextResponse.json({ ok: true });
}
