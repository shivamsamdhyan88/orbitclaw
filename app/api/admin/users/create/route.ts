import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { requireAdmin } from "@/lib/admin-guard";
import { prisma } from "@/lib/prisma";

function isValidEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export async function POST(req: Request) {
  await requireAdmin();
  const body = (await req.json().catch(() => null)) as
    | { email?: string; name?: string; password?: string; plan?: string }
    | null;

  const email = (body?.email || "").trim().toLowerCase();
  const name = (body?.name || "").trim() || null;
  const password = body?.password || "";
  const plan = (body?.plan as "free" | "starter" | "pro") || "free";

  if (!email || !isValidEmail(email)) {
    return NextResponse.json({ error: "Valid email required." }, { status: 400 });
  }
  if (password.length < 6) {
    return NextResponse.json({ error: "Password must be at least 6 characters." }, { status: 400 });
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return NextResponse.json({ error: "User with this email already exists." }, { status: 409 });
  }

  const passwordHash = await bcrypt.hash(password, 12);

  await prisma.user.create({
    data: {
      email,
      name,
      plan,
      status: "active",
      password: { create: { passwordHash } },
    },
  });

  return NextResponse.json({ ok: true });
}
