import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { requireAdmin } from "@/lib/admin-guard";
import { prisma } from "@/lib/prisma";

export async function POST(req: Request) {
  await requireAdmin();
  const body = (await req.json().catch(() => null)) as
    | { userId?: number | string; newPassword?: string }
    | null;

  const rawId = body?.userId;
  const userId = typeof rawId === "number" ? rawId : parseInt(String(rawId ?? ""), 10);
  const newPassword = (body?.newPassword || "").trim();

  if (!rawId || isNaN(userId) || newPassword.length < 6) {
    return NextResponse.json(
      { error: "userId and newPassword (min 6 chars) required." },
      { status: 400 }
    );
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, password: true },
  });

  if (!user) {
    return NextResponse.json({ error: "User not found." }, { status: 404 });
  }

  const passwordHash = await bcrypt.hash(newPassword, 12);

  if (user.password) {
    await prisma.userPassword.update({
      where: { userId },
      data: { passwordHash },
    });
  } else {
    await prisma.userPassword.create({
      data: { userId, passwordHash },
    });
  }

  return NextResponse.json({ ok: true });
}
