import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";

function tokenPath(botId: string): string {
  return path.join(process.cwd(), ".runtime", "openclaw", botId, "gateway-token.txt");
}

/** Write gateway token to file (permissions 600). */
export async function writeGatewayToken(botId: string, token: string): Promise<void> {
  const p = tokenPath(botId);
  await writeFile(p, token.trim(), { mode: 0o600, encoding: "utf8" });
}

/** Read gateway token from file. Returns null if missing. */
export async function readGatewayToken(botId: string): Promise<string | null> {
  try {
    const p = tokenPath(botId);
    const s = await readFile(p, "utf8");
    return s?.trim() || null;
  } catch {
    return null;
  }
}
