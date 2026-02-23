import { NextResponse } from "next/server";
import QRCode from "qrcode";
import { getAdminEmailFromRequest } from "@/lib/admin-guard";
import { startTotpSetup } from "@/lib/admin-totp";
import { recordAdminEvent } from "@/lib/admin-events";

export const runtime = "nodejs";

export async function POST() {
  const email = await getAdminEmailFromRequest();
  if (!email) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { secret, otpauthUrl } = await startTotpSetup({ adminEmail: email });
  const qrDataUrl = await QRCode.toDataURL(otpauthUrl, { margin: 1, scale: 6 });

  await recordAdminEvent({
    actorEmail: email,
    type: "admin.2fa.setup_started",
    message: "Generated new TOTP secret",
  });

  return NextResponse.json({
    ok: true,
    secret,
    otpauthUrl,
    qrDataUrl,
  });
}

