import { readFile, writeFile } from "node:fs/promises";

export type EnvUpdate = Record<string, string>;

function escapeEnvValue(value: string): string {
  // Always quote to avoid parsing issues with special chars.
  return `"${value.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`;
}

export async function readEnvFile(path: string): Promise<string | null> {
  try {
    return await readFile(path, "utf8");
  } catch {
    return null;
  }
}

export function maskSecret(value: string | null | undefined): string {
  if (!value) return "Not set";
  const v = value.trim();
  if (v.length <= 6) return "Set";
  return `${v.slice(0, 3)}…${v.slice(-3)}`;
}

export async function upsertEnvFile(path: string, updates: EnvUpdate) {
  const existing = await readEnvFile(path);
  const header =
    "# Local overrides (written by /admin). Do not commit.\n" +
    "# You must restart the server after changing these.\n\n";

  const lines = (existing ?? header).split(/\r?\n/);
  const keys = Object.keys(updates);
  const seen = new Set<string>();

  const nextLines = lines.map((line) => {
    const m = line.match(/^([A-Z0-9_]+)=/);
    if (!m) return line;
    const key = m[1];
    if (!Object.prototype.hasOwnProperty.call(updates, key)) return line;
    seen.add(key);
    return `${key}=${escapeEnvValue(updates[key])}`;
  });

  for (const key of keys) {
    if (seen.has(key)) continue;
    nextLines.push(`${key}=${escapeEnvValue(updates[key])}`);
  }

  // Trim trailing empty lines
  while (nextLines.length > 0 && nextLines[nextLines.length - 1].trim() === "") {
    nextLines.pop();
  }
  nextLines.push("");

  await writeFile(path, nextLines.join("\n"), "utf8");
}

