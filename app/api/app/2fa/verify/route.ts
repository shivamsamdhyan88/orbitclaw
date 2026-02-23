import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { enableUserTotp } from "@/lib/user-totp";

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

  const body = (await req.json().catch(() => null)) as { code?: string } | null;
  const code = (body?.code ?? "").trim();
  if (!code) {
    return NextResponse.json({ error: "Code required." }, { status: 400 });
  }

  const result = await enableUserTotp(id, code);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }
  return NextResponse.json({ ok: true });
}
