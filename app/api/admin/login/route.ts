import { NextResponse } from "next/server";
import { cookies, headers } from "next/headers";
import { verifyAdminPassword } from "@/lib/admin-user";
import {
  createAdminSessionToken,
  getAdminSessionCookieName,
} from "@/lib/admin-session";
import { prisma } from "@/lib/prisma";
import { verifyTotpCode } from "@/lib/admin-totp";
import {
  checkAdminLoginRateLimit,
  recordAdminLoginAttempt,
} from "@/lib/login-rate-limit";

export const runtime = "nodejs";

async function getClientIp(): Promise<string> {
  try {
    const headersList = await headers();
    const forwarded = headersList.get("x-forwarded-for");
    const ip = forwarded?.split(",")[0]?.trim() || headersList.get("x-real-ip") || "unknown";
    return ip || "unknown";
  } catch {
    return "unknown";
  }
}

export async function POST(req: Request) {
  const ip = await getClientIp();

  const body = (await req.json().catch(() => null)) as
    | { email?: string; password?: string; totpCode?: string }
    | null;
  if (!body?.email || !body?.password) {
    return NextResponse.json({ error: "Missing email/password." }, { status: 400 });
  }

  const rateLimit = await checkAdminLoginRateLimit(ip);
  if (!rateLimit.allowed) {
    return NextResponse.json(
      {
        error: `Too many login attempts. Try again in ${rateLimit.retryAfterMinutes} minute(s).`,
      },
      { status: 429 }
    );
  }

  const result = await verifyAdminPassword({
    email: body.email,
    password: body.password,
  });

  if (!result.ok) {
    await recordAdminLoginAttempt({ ip, email: body.email, success: false });
    return NextResponse.json({ error: "Invalid credentials." }, { status: 401 });
  }

  const admin = await prisma.adminUser.findUnique({
    where: { email: result.email },
    select: { totpEnabled: true },
  });
  if (admin?.totpEnabled) {
    const code = (body.totpCode || "").trim();
    if (!code) {
      return NextResponse.json(
        { error: "2FA code required.", twoFactorRequired: true },
        { status: 401 }
      );
    }
    const ok = await verifyTotpCode({ adminEmail: result.email, code });
    if (!ok) {
      await recordAdminLoginAttempt({ ip, email: result.email, success: false });
      return NextResponse.json(
        { error: "Invalid 2FA code.", twoFactorRequired: true },
        { status: 401 }
      );
    }
    await prisma.adminUser.update({
      where: { email: result.email },
      data: { totpLastUsedAt: new Date() },
    });
  }

  await recordAdminLoginAttempt({ ip, email: result.email, success: true });

  const token = createAdminSessionToken(result.email);
  const cookieStore = await cookies();
  cookieStore.set(getAdminSessionCookieName(), token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
  });

  return NextResponse.json({ ok: true });
}

