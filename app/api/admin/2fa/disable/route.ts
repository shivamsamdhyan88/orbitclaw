import { NextResponse } from "next/server";
import { getAdminEmailFromRequest } from "@/lib/admin-guard";
import { verifyAdminPassword } from "@/lib/admin-user";
import { disableTotp, verifyTotpCode } from "@/lib/admin-totp";
import { recordAdminEvent } from "@/lib/admin-events";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const email = await getAdminEmailFromRequest();
  if (!email) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await req.json().catch(() => null)) as
    | { currentPassword?: string; code?: string }
    | null;

  const currentPassword = body?.currentPassword || "";
  const code = (body?.code || "").trim();
  if (!currentPassword || !code) {
    return NextResponse.json(
      { error: "Current password and 2FA code are required." },
      { status: 400 }
    );
  }

  const pass = await verifyAdminPassword({ email, password: currentPassword });
  if (!pass.ok) {
    return NextResponse.json({ error: "Current password is incorrect." }, { status: 400 });
  }

  const ok = await verifyTotpCode({ adminEmail: email, code });
  if (!ok) {
    return NextResponse.json({ error: "Invalid 2FA code." }, { status: 400 });
  }

  await disableTotp({ adminEmail: email });

  await recordAdminEvent({
    actorEmail: email,
    type: "admin.2fa.disabled",
    message: "TOTP disabled",
  });

  return NextResponse.json({ ok: true });
}

