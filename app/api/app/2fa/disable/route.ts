import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { disableUserTotp } from "@/lib/user-totp";

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  const rawId = (session?.user as { id?: number | string } | undefined)?.id;
  const id =
    typeof rawId === "number"
      ? rawId
      : typeof rawId === "string"
        ? parseInt(rawId, 10)
        : NaN;
  if (!id || isNaN(id)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await req.json().catch(() => null)) as { password?: string } | null;
  const password = body?.password ?? "";

  const user = await prisma.user.findUnique({
    where: { id },
    select: { password: { select: { passwordHash: true } } },
  });
  if (!user?.password?.passwordHash) {
    return NextResponse.json({ error: "User not found." }, { status: 400 });
  }

  const ok = await bcrypt.compare(password, user.password.passwordHash);
  if (!ok) {
    return NextResponse.json({ error: "Password is incorrect." }, { status: 400 });
  }

  await disableUserTotp(id);
  return NextResponse.json({ ok: true });
}
