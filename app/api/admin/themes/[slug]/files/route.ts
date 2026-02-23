import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-guard";
import { getThemeDir, isAllowedFilename } from "@/lib/themes-path";
import fs from "node:fs";
import path from "node:path";

const FILES = ["theme.json", "styles.css"];

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  await requireAdmin();
  const { slug } = await params;
  try {
    const themeDir = getThemeDir(slug);
    if (!fs.existsSync(themeDir)) {
      return NextResponse.json({ error: "Theme not found" }, { status: 404 });
    }
    const files = FILES.filter((f) => fs.existsSync(path.join(themeDir, f)));
    return NextResponse.json({ files });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Invalid theme";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
