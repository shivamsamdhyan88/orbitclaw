import { NextResponse } from "next/server";
import { verifyBotApiAuth } from "@/lib/bot-api-auth";
import { readdir, readFile, stat } from "node:fs/promises";
import path from "node:path";

export const dynamic = "force-dynamic";

/**
 * GET /api/bot/get-latest-usage
 * Auth: X-Bot-Id, X-Bot-Secret
 * Returns: { input, output, cacheRead, cacheWrite, totalTokens, model } or null
 *
 * Reads OpenClaw session logs from .runtime/openclaw/{botId}/agents/main/sessions/
 * and returns usage from the most recent assistant message.
 */
export async function GET(req: Request) {
  const auth = await verifyBotApiAuth(req);
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { botId } = auth;
  const sessionsDir = path.join(
    process.cwd(),
    ".runtime",
    "openclaw",
    String(botId),
    "agents",
    "main",
    "sessions"
  );

  try {
    const entries = await readdir(sessionsDir, { withFileTypes: true });
    const jsonlFiles = entries
      .filter((e) => e.isFile() && e.name.endsWith(".jsonl"))
      .map((e) => path.join(sessionsDir, e.name));

    if (jsonlFiles.length === 0) {
      return NextResponse.json({ usage: null });
    }

    // Pick most recently modified .jsonl file
    let latestFile = jsonlFiles[0];
    let latestMtime = 0;
    for (const f of jsonlFiles) {
      const st = await stat(f);
      if (st.mtimeMs > latestMtime) {
        latestMtime = st.mtimeMs;
        latestFile = f;
      }
    }

    const content = await readFile(latestFile, "utf-8");
    const lines = content.trim().split("\n").filter(Boolean);

    // Find last assistant message with usage (iterate backwards)
    for (let i = lines.length - 1; i >= 0; i--) {
      try {
        const obj = JSON.parse(lines[i]);
        if (obj.type === "message" && obj.message?.role === "assistant" && obj.message?.usage) {
          const u = obj.message.usage;
          return NextResponse.json({
            usage: {
              input: u.input ?? 0,
              output: u.output ?? 0,
              cacheRead: u.cacheRead ?? 0,
              cacheWrite: u.cacheWrite ?? 0,
              totalTokens: u.totalTokens ?? 0,
              model: obj.message.model ?? null,
            },
          });
        }
      } catch {
        continue;
      }
    }

    return NextResponse.json({ usage: null });
  } catch (err) {
    // Path missing, permission error, etc.
    return NextResponse.json({ usage: null });
  }
}
