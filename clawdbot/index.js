import { Telegraf } from "telegraf";

const token = process.env.TELEGRAM_BOT_TOKEN;
if (!token) {
  throw new Error("Missing TELEGRAM_BOT_TOKEN");
}

const selectedModel = process.env.SELECTED_MODEL || "unknown";
const openaiApiKey = process.env.OPENAI_API_KEY;
const openaiModel = process.env.OPENAI_MODEL || "gpt-4o-mini";
if (!openaiApiKey) {
  throw new Error("Missing OPENAI_API_KEY");
}

const bot = new Telegraf(token);

// #region agent log
const _log = (msg, data, hypothesisId) => {
  const payload = {sessionId:'90dc2e',location:'clawdbot/index.js',message:msg,data:data||{},hypothesisId,timestamp:Date.now()};
  fetch('http://127.0.0.1:7243/ingest/ed986f88-d414-48df-9d28-caf89d7d319b',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'90dc2e'},body:JSON.stringify(payload)}).catch(()=>{});
  try { require('fs').appendFileSync(require('path').join(__dirname,'debug-90dc2e.log'), JSON.stringify(payload)+'\n'); } catch (_) {}
};
// #endregion
async function askOpenAI(prompt) {
  _log("askOpenAI called", { model: openaiModel, promptLen: prompt?.length }, "H4");
  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${openaiApiKey}`,
    },
    body: JSON.stringify({
      model: openaiModel,
      messages: [{ role: "user", content: prompt }],
    }),
  });
  _log("fetch completed", { status: res.status, ok: res.ok }, res.ok ? "H5" : "H1");
  if (!res.ok) {
    const txt = await res.text().catch(() => "");
    _log("OpenAI error response", { status: res.status, bodyPreview: txt?.slice(0, 500) }, "H1");
    throw new Error(`OpenAI error ${res.status}: ${txt}`);
  }
  let data;
  try {
    data = await res.json();
  } catch (parseErr) {
    _log("res.json failed", { err: String(parseErr?.message) }, "H3");
    throw parseErr;
  }
  const content = data?.choices?.[0]?.message?.content;
  _log("response parsed", { hasContent: !!content, contentLen: content?.length }, "H5");
  if (typeof content === "string" && content.length) {
    return content;
  }
  return "No response text.";
}

bot.start(async (ctx) => {
  await ctx.reply(
    `ClawDBot is live.\n\nSelected model: ${selectedModel}\nModel runtime: ${openaiModel}\n\nSend any message and I will reply using AI (MVP).`
  );
});

bot.command("health", async (ctx) => {
  await ctx.reply("ok");
});

bot.on("text", async (ctx) => {
  const text = ctx.message.text || "";
  try {
    // Very small prompt for MVP
    const reply = await askOpenAI(text);
    await ctx.reply(reply.slice(0, 3500));
  } catch (e) {
    const errData = { message: e?.message, name: e?.name };
    _log("askOpenAI/ctx.reply error", { ...errData, stack: e?.stack?.slice(0, 300) }, "H2");
    console.error("[ClawDBot DEBUG]", JSON.stringify(errData, null, 2));
    await ctx.reply("AI error. Please try again.");
    console.error(e);
  }
});

bot.launch().then(() => {
  console.log("ClawDBot started");
});

process.once("SIGINT", () => bot.stop("SIGINT"));
process.once("SIGTERM", () => bot.stop("SIGTERM"));

