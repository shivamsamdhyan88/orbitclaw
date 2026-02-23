import { NextResponse } from "next/server";
import { getSiteSettings } from "@/lib/site-settings";

export async function GET() {
  const settings = await getSiteSettings();
  const custom = settings.customSitemap?.trim();
  if (custom) {
    return new NextResponse(custom, {
      headers: { "content-type": "application/xml" },
    });
  }
  const base = process.env.NEXT_PUBLIC_APP_URL || "https://example.com";
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>${base}</loc><changefreq>weekly</changefreq><priority>1</priority></url>
  <url><loc>${base}/login</loc><changefreq>monthly</changefreq><priority>0.8</priority></url>
  <url><loc>${base}/signup</loc><changefreq>monthly</changefreq><priority>0.8</priority></url>
</urlset>`;
  return new NextResponse(xml, {
    headers: { "content-type": "application/xml" },
  });
}
