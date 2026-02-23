import path from "node:path";
import fs from "node:fs";

const ALLOWED_EXTENSIONS = [".tsx", ".ts", ".jsx", ".js", ".css", ".json"];
const EXCLUDE_DIRS = ["api", "node_modules", ".next"];

function listDirRecursive(dir: string, prefix: string, result: string[]): void {
  if (!fs.existsSync(dir)) return;
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const e of entries) {
    const relPath = prefix ? `${prefix}/${e.name}` : e.name;
    const fullPath = path.join(dir, e.name);
    if (e.isDirectory()) {
      if (EXCLUDE_DIRS.includes(e.name)) continue;
      listDirRecursive(fullPath, relPath, result);
    } else if (e.isFile()) {
      const ext = path.extname(e.name).toLowerCase();
      if (ALLOWED_EXTENSIONS.includes(ext) || e.name === "theme.json") {
        result.push(relPath);
      }
    }
  }
}

export function listFrontendFiles(): string[] {
  const cwd = process.cwd();
  const result: string[] = [];

  const appDir = path.join(cwd, "app");
  if (fs.existsSync(appDir)) {
    listDirRecursive(appDir, "app", result);
  }

  const themesDir = path.join(cwd, "themes", "default");
  if (fs.existsSync(themesDir)) {
    listDirRecursive(themesDir, "themes/default", result);
  }

  return result.sort();
}

export function resolveFrontendFilePath(relativePath: string): string {
  const cwd = process.cwd();
  const normalized = path.normalize(relativePath).replace(/^(\.\.(\/|\\|$))+/, "");
  if (normalized.includes("..")) {
    throw new Error("Invalid path");
  }
  const fullPath = path.join(cwd, normalized);
  const realCwd = path.resolve(cwd);
  const realFull = path.resolve(fullPath);
  if (!realFull.startsWith(realCwd)) {
    throw new Error("Invalid path");
  }
  const appDir = path.resolve(realCwd, "app");
  const themesDir = path.resolve(realCwd, "themes", "default");
  const isInApp = realFull.startsWith(appDir + path.sep) || realFull === appDir;
  const isInThemes = realFull.startsWith(themesDir + path.sep) || realFull === themesDir;
  if (!isInApp && !isInThemes) {
    throw new Error("Path not in allowed directories");
  }
  return fullPath;
}

export function isAllowedFrontendFile(filename: string): boolean {
  const ext = path.extname(filename).toLowerCase();
  return (
    ALLOWED_EXTENSIONS.includes(ext) ||
    filename === "theme.json"
  );
}
