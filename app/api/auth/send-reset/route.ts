import { NextResponse } from "next/server";
import { getSiteSettings } from "@/lib/site-settings";

export async function POST(req: Request) {
  const settings = await getSiteSettings();
  if (!settings.resetPasswordEnabled) {
    return NextResponse.json(
      { error: "Password reset is not available." },
      { status: 403 }
    );
  }

  const body = (await req.json().catch(() => null)) as { email?: string } | null;
  const email = (body?.email || "").trim().toLowerCase();
  if (!email) {
    return NextResponse.json({ error: "Email required." }, { status: 400 });
  }

  // TODO: Generate reset token, store in DB, send email.
  // For now return success (don't reveal if email exists).
  return NextResponse.json({ ok: true });
}
