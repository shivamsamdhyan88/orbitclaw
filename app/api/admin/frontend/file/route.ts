import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-guard";
import {
  resolveFrontendFilePath,
  isAllowedFrontendFile,
} from "@/lib/frontend-files";
import fs from "node:fs";
import path from "node:path";

export async function GET(req: Request) {
  await requireAdmin();
  const filePath = new URL(req.url).searchParams.get("path");
  if (!filePath || filePath.includes("..")) {
    return NextResponse.json({ error: "Invalid path" }, { status: 400 });
  }
  if (!isAllowedFrontendFile(path.basename(filePath))) {
    return NextResponse.json({ error: "Invalid file type" }, { status: 400 });
  }
  try {
    const fullPath = resolveFrontendFilePath(filePath);
    if (!fs.existsSync(fullPath) || !fs.statSync(fullPath).isFile()) {
      return NextResponse.json({ error: "File not found" }, { status: 404 });
    }
    const content = fs.readFileSync(fullPath, "utf8");
    return NextResponse.json({ content });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Invalid path";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}

export async function PUT(req: Request) {
  await requireAdmin();
  let body: { path?: string; content?: string };
  try {
    body = (await req.json()) as { path?: string; content?: string };
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const filePath = body.path ?? "";
  if (!filePath || filePath.includes("..")) {
    return NextResponse.json({ error: "Invalid path" }, { status: 400 });
  }
  if (!isAllowedFrontendFile(path.basename(filePath))) {
    return NextResponse.json({ error: "Invalid file type" }, { status: 400 });
  }
  const content = typeof body.content === "string" ? body.content : "";
  try {
    const fullPath = resolveFrontendFilePath(filePath);
    const dir = path.dirname(fullPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(fullPath, content, "utf8");
    return NextResponse.json({ ok: true });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Failed to save";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
