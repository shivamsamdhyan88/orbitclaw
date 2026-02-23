import path from "node:path";
import { NextResponse } from "next/server";
import { getAdminUsernameFromRequest } from "@/lib/admin-guard";
import { upsertEnvFile } from "@/lib/env-file";

export const runtime = "nodejs";

function envLocalPath() {
  return path.join(process.cwd(), ".env.local");
}

export async function POST(req: Request) {
  const admin = await getAdminUsernameFromRequest();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await req.json().catch(() => null)) as
    | { GOOGLE_CLIENT_ID?: string; GOOGLE_CLIENT_SECRET?: string }
    | null;

  const clientId = (body?.GOOGLE_CLIENT_ID || "").trim();
  const clientSecret = (body?.GOOGLE_CLIENT_SECRET || "").trim();
  if (!clientId || !clientSecret) {
    return NextResponse.json(
      { error: "Both GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET are required." },
      { status: 400 }
    );
  }

  await upsertEnvFile(envLocalPath(), {
    GOOGLE_CLIENT_ID: clientId,
    GOOGLE_CLIENT_SECRET: clientSecret,
  });

  return NextResponse.json({ ok: true });
}

