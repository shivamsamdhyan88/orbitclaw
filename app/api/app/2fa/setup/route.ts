import { NextResponse } from "next/server";
import QRCode from "qrcode";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { startUserTotpSetup } from "@/lib/user-totp";

export async function POST() {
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

  const { secret, otpauthUrl } = await startUserTotpSetup(id);
  const qrDataUrl = await QRCode.toDataURL(otpauthUrl, { margin: 1, scale: 6 });

  return NextResponse.json({ ok: true, secret, otpauthUrl, qrDataUrl });
}
