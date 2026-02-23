import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-guard";
import { getThemeDir, isAllowedFilename } from "@/lib/themes-path";
import fs from "node:fs";
import path from "node:path";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ slug: string; filename: string }> }
) {
  await requireAdmin();
  const { slug, filename } = await params;
  if (!isAllowedFilename(filename)) {
    return NextResponse.json({ error: "Invalid file" }, { status: 400 });
  }
  try {
    const themeDir = getThemeDir(slug);
    const filePath = path.join(themeDir, filename);
    if (!fs.existsSync(filePath)) {
      return NextResponse.json({ error: "File not found" }, { status: 404 });
    }
    const content = fs.readFileSync(filePath, "utf8");
    return NextResponse.json({ content });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Invalid theme";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ slug: string; filename: string }> }
) {
  await requireAdmin();
  const { slug, filename } = await params;
  if (!isAllowedFilename(filename)) {
    return NextResponse.json({ error: "Invalid file" }, { status: 400 });
  }
  let body: { content?: string };
  try {
    body = (await req.json()) as { content?: string };
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const content = typeof body.content === "string" ? body.content : "";
  try {
    const themeDir = getThemeDir(slug);
    if (!fs.existsSync(themeDir)) {
      return NextResponse.json({ error: "Theme not found" }, { status: 404 });
    }
    const filePath = path.join(themeDir, filename);
    fs.writeFileSync(filePath, content, "utf8");
    return NextResponse.json({ ok: true });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Failed to save";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
