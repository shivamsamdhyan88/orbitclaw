import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-guard";

export async function GET() {
  await requireAdmin();
  return NextResponse.json({ theme: "default" });
}
