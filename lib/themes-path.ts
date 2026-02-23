import path from "node:path";
import fs from "node:fs";

const THEMES_DIR = path.join(process.cwd(), "themes");
const ALLOWED_FILES = ["theme.json", "styles.css"];

export function getThemesDir(): string {
  return THEMES_DIR;
}

export function getThemeDir(slug: string): string {
  const safeSlug = slug.replace(/[^a-z0-9-_]/gi, "");
  if (!safeSlug || safeSlug !== slug) {
    throw new Error("Invalid theme slug");
  }
  return path.join(THEMES_DIR, safeSlug);
}

export function isAllowedFilename(filename: string): boolean {
  return ALLOWED_FILES.includes(filename);
}

export function listThemes(): { slug: string; name: string }[] {
  if (!fs.existsSync(THEMES_DIR)) return [];
  const entries = fs.readdirSync(THEMES_DIR, { withFileTypes: true });
  const themes: { slug: string; name: string }[] = [];
  for (const e of entries) {
    if (!e.isDirectory()) continue;
    const themePath = path.join(THEMES_DIR, e.name);
    const jsonPath = path.join(themePath, "theme.json");
    if (!fs.existsSync(jsonPath)) continue;
    try {
      const raw = fs.readFileSync(jsonPath, "utf8");
      const data = JSON.parse(raw) as { name?: string; slug?: string };
      themes.push({
        slug: data.slug ?? e.name,
        name: data.name ?? e.name,
      });
    } catch {
      themes.push({ slug: e.name, name: e.name });
    }
  }
  return themes;
}
