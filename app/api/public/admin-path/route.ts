import { NextResponse } from "next/server";
import { getSiteSettings } from "@/lib/site-settings";

export const runtime = "nodejs";

/** Public API for middleware - returns admin base path only. No auth. */
export async function GET() {
  const settings = await getSiteSettings();
  const adminBasePath = settings.adminBasePath?.trim() || "admin";
  return NextResponse.json({ adminBasePath });
}
