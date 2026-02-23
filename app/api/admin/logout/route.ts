import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getAdminSessionCookieName } from "@/lib/admin-session";

export const runtime = "nodejs";

export async function POST() {
  const cookieStore = await cookies();
  cookieStore.set(getAdminSessionCookieName(), "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: new Date(0),
  });
  return NextResponse.json({ ok: true });
}

