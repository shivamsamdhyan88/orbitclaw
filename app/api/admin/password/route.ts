import { NextResponse } from "next/server";
import { getAdminUsernameFromRequest } from "@/lib/admin-guard";
import { changeAdminPassword } from "@/lib/admin-user";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const email = await getAdminUsernameFromRequest();
  if (!email) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await req.json().catch(() => null)) as
    | { currentPassword?: string; newPassword?: string }
    | null;

  const currentPassword = body?.currentPassword || "";
  const newPassword = body?.newPassword || "";

  const result = await changeAdminPassword({
    email,
    currentPassword,
    newPassword,
  });

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  return NextResponse.json({ ok: true });
}

