import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-guard";
import { listFrontendFiles } from "@/lib/frontend-files";

export async function GET() {
  await requireAdmin();
  try {
    const files = listFrontendFiles();
    return NextResponse.json({ files });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Failed to list files";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
