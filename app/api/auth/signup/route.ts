import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { getSiteSettings } from "@/lib/site-settings";

export const runtime = "nodejs";

function isValidEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export async function POST(req: Request) {
  const settings = await getSiteSettings();
  if (!settings.signupEnabled) {
    return NextResponse.json(
      { error: "Signup is currently disabled." },
      { status: 403 }
    );
  }

  const body = (await req.json().catch(() => null)) as
    | { email?: string; name?: string; password?: string; termsAccepted?: boolean }
    | null;

  const email = (body?.email || "").trim().toLowerCase();
  const name = (body?.name || "").trim() || null;
  const password = body?.password || "";
  const termsAccepted = !!body?.termsAccepted;

  if (settings.termsEnabled && !termsAccepted) {
    return NextResponse.json(
      { error: "You must accept the terms to create an account." },
      { status: 400 }
    );
  }

  if (!email || !isValidEmail(email)) {
    return NextResponse.json({ error: "Enter a valid email." }, { status: 400 });
  }
  if (password.trim().length < 6) {
    return NextResponse.json(
      { error: "Password must be at least 6 characters." },
      { status: 400 }
    );
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return NextResponse.json(
      { error: "Account already exists. Please sign in." },
      { status: 409 }
    );
  }

  const passwordHash = await bcrypt.hash(password, 12);

  const user = await prisma.user.create({
    data: {
      email,
      name,
      password: { create: { passwordHash } },
      status: "active",
      plan: "free",
    },
    select: { id: true, email: true },
  });

  return NextResponse.json({ ok: true, user });
}

