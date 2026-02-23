/**
 * Single Credits Watcher - manages usage & deduction for ALL deployments.
 * Reads session logs from .runtime/openclaw per botId, deducts, stops Gateway when balance 0.
 * Gateway handles Telegram directly.
 */

import { readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const RUNTIME_BASE = process.env.RUNTIME_BASE || "/app/runtime";
const STATE_FILE = "/tmp/credits-watcher-state.json";
const POLL_INTERVAL_MS = 5000;
const appUrl = (process.env.APP_URL || "").replace(/\/$/, "");
const watcherSecret = process.env.CREDITS_WATCHER_SECRET;

if (!appUrl || !watcherSecret) {
  throw new Error("Missing APP_URL or CREDITS_WATCHER_SECRET");
}

const watcherHeaders = {
  "X-Credits-Watcher-Secret": watcherSecret,
};

function apiHeaders(botId, apiSecret) {
  return {
    "X-Bot-Id": String(botId),
    "X-Bot-Secret": apiSecret,
    "Content-Type": "application/json",
  };
}

async function fetchBots() {
  const res = await fetch(`${appUrl}/api/bot/list-bots-for-watcher`, {
    headers: watcherHeaders,
  });
  if (!res.ok) throw new Error(`List bots failed: ${res.status}`);
  const data = await res.json();
  return data.bots || [];
}

async function checkCredits(botId, apiSecret) {
  const res = await fetch(`${appUrl}/api/bot/check-credits`, {
    headers: apiHeaders(botId, apiSecret),
  });
  if (!res.ok) throw new Error(`Check credits failed: ${res.status}`);
  return res.json();
}

async function deductUsage(botId, apiSecret, modelId, inputTokens, outputTokens) {
  const res = await fetch(`${appUrl}/api/bot/deduct-usage`, {
    method: "POST",
    headers: apiHeaders(botId, apiSecret),
    body: JSON.stringify({ modelId, inputTokens, outputTokens }),
  });
  if (!res.ok) throw new Error(`Deduct failed: ${res.status}`);
  return res.json();
}

async function stopGateway(botId, apiSecret) {
  const res = await fetch(`${appUrl}/api/bot/stop-gateway`, {
    method: "POST",
    headers: apiHeaders(botId, apiSecret),
  });
  if (!res.ok) {
    console.error(`[Credits Watcher] Stop gateway ${botId} failed:`, res.status);
  }
}

async function loadState() {
  try {
    const data = await readFile(STATE_FILE, "utf-8");
    return JSON.parse(data);
  } catch {
    return {};
  }
}

async function saveState(state) {
  await writeFile(STATE_FILE, JSON.stringify(state, null, 0), "utf-8");
}

async function listBotDirs() {
  try {
    const openclawDir = path.join(RUNTIME_BASE, "openclaw");
    const entries = await readdir(openclawDir, { withFileTypes: true });
    return entries
      .filter((e) => e.isDirectory())
      .map((e) => e.name);
  } catch {
    return [];
  }
}

async function scanSessionFiles(botId) {
  const sessionsDir = path.join(
    RUNTIME_BASE,
    "openclaw",
    String(botId),
    "agents",
    "main",
    "sessions"
  );
  try {
    const entries = await readdir(sessionsDir, { withFileTypes: true });
    return entries
      .filter((e) => e.isFile() && e.name.endsWith(".jsonl"))
      .map((e) => path.join(sessionsDir, e.name));
  } catch {
    return [];
  }
}

async function processBot(botId, apiSecret, state) {
  const botKey = `bot_${botId}`;
  const fileState = state[botKey] || {};
  const files = await scanSessionFiles(botId);

  for (const filePath of files) {
    const fileName = path.basename(filePath);
    let content;
    try {
      content = await readFile(filePath, "utf-8");
    } catch {
      continue;
    }

    const lines = content.trim().split("\n").filter(Boolean);
    const lastProcessed = fileState[fileName] ?? -1;

    for (let i = lastProcessed + 1; i < lines.length; i++) {
      try {
        const obj = JSON.parse(lines[i]);
        if (
          obj.type === "message" &&
          obj.message?.role === "assistant" &&
          obj.message?.usage
        ) {
          const u = obj.message.usage;
          const input = u.input ?? 0;
          const output = u.output ?? 0;
          const modelId = obj.message.model || "anthropic/claude-opus-4-6";

          if (input > 0 || output > 0) {
            await deductUsage(botId, apiSecret, modelId, input, output);
          }
        }
      } catch {
        // Skip malformed lines
      }
      fileState[fileName] = i;
    }
  }

  state[botKey] = fileState;
}

async function poll() {
  try {
    const bots = await fetchBots();
    const botMap = new Map(bots.map((b) => [b.id, b.apiSecret]));
    const botDirs = await listBotDirs();

    const state = await loadState();

    for (const dirName of botDirs) {
      const botId = parseInt(dirName, 10);
      if (!Number.isFinite(botId)) continue;

      const apiSecret = botMap.get(botId);
      if (!apiSecret) continue;

      try {
        const check = await checkCredits(botId, apiSecret);
        if (!check.allowed) {
          console.log(`[Credits Watcher] Bot ${botId} balance 0, stopping Gateway...`);
          await stopGateway(botId, apiSecret);
          continue;
        }

        await processBot(botId, apiSecret, state);
      } catch (err) {
        console.error(`[Credits Watcher] Bot ${botId} error:`, err?.message || err);
      }
    }

    await saveState(state);
  } catch (err) {
    console.error("[Credits Watcher] Poll error:", err?.message || err);
  }
}

async function main() {
  console.log("[Credits Watcher] Single watcher started (all deployments)");

  await poll();
  setInterval(poll, POLL_INTERVAL_MS);
}

main().catch((err) => {
  console.error("[Credits Watcher] Fatal:", err);
  process.exit(1);
});
