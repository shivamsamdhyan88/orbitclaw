import { NextResponse } from "next/server";
import { getAdminEmailFromRequest } from "@/lib/admin-guard";
import { enableTotp } from "@/lib/admin-totp";
import { recordAdminEvent } from "@/lib/admin-events";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const email = await getAdminEmailFromRequest();
  if (!email) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await req.json().catch(() => null)) as { code?: string } | null;
  const code = (body?.code || "").trim();
  if (!code) {
    return NextResponse.json({ error: "Missing code." }, { status: 400 });
  }

  const result = await enableTotp({ adminEmail: email, code });
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  await recordAdminEvent({
    actorEmail: email,
    type: "admin.2fa.enabled",
    message: "TOTP enabled",
  });

  return NextResponse.json({ ok: true });
}

