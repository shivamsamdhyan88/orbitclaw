import { NextResponse } from "next/server";
import { getSiteSettings } from "@/lib/site-settings";

export async function GET() {
  const settings = await getSiteSettings();
  const custom = settings.customRobots?.trim();
  if (custom) {
    return new NextResponse(custom, {
      headers: { "content-type": "text/plain" },
    });
  }
  const txt = "User-agent: *\nAllow: /\nDisallow: /admin/\nDisallow: /api/";
  return new NextResponse(txt, {
    headers: { "content-type": "text/plain" },
  });
}
