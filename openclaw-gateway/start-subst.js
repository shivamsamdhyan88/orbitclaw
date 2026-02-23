#!/usr/bin/env node
const fs = require("fs");
const path = process.env.OPENCLAW_CONFIG_PATH || process.env.HOME + "/.openclaw/openclaw.json";
if (!fs.existsSync(path)) process.exit(0);
let c = fs.readFileSync(path, "utf8");
c = c.replace(/\$\{OPENCLAW_GATEWAY_TOKEN\}/g, process.env.OPENCLAW_GATEWAY_TOKEN || "");
c = c.replace(/\$\{OPENCLAW_AGENT_MODEL\}/g, process.env.OPENCLAW_AGENT_MODEL || "");
c = c.replace(/\$\{TELEGRAM_BOT_TOKEN\}/g, process.env.TELEGRAM_BOT_TOKEN || "");
fs.writeFileSync(path, c);
