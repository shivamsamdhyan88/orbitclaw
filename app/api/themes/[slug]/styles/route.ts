import { NextResponse } from "next/server";
import { getThemeDir } from "@/lib/themes-path";
import fs from "node:fs";
import path from "node:path";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const safeSlug = (slug ?? "default").replace(/[^a-z0-9-_]/gi, "") || "default";
  try {
    const themeDir = getThemeDir(safeSlug);
    const filePath = path.join(themeDir, "styles.css");
    if (!fs.existsSync(filePath)) {
      return new NextResponse("/* Theme not found */", {
        status: 404,
        headers: { "Content-Type": "text/css" },
      });
    }
    const content = fs.readFileSync(filePath, "utf8");
    return new NextResponse(content, {
      headers: {
        "Content-Type": "text/css",
        "Cache-Control": "public, max-age=60",
      },
    });
  } catch {
    return new NextResponse("/* Theme error */", {
      status: 500,
      headers: { "Content-Type": "text/css" },
    });
  }
}
