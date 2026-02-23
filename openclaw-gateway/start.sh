#!/bin/sh
set -eu

export HOME="${HOME:-/root}"
mkdir -p "$HOME/.openclaw"

# Gateway handles Telegram directly. Bind 0.0.0.0 for container networking.
CONFIG_PATH="$HOME/.openclaw/openclaw.json"

if [ ! -f "$CONFIG_PATH" ]; then
  cat >"$CONFIG_PATH" <<'EOF'
{
  gateway: {
    mode: "local",
    bind: "0.0.0.0",
    port: 18789,
    auth: {
      token: "${OPENCLAW_GATEWAY_TOKEN}",
    },
  },
  channels: {
    telegram: {
      enabled: true,
      botToken: "${TELEGRAM_BOT_TOKEN}",
      dmPolicy: "open",
      allowFrom: ["*"],
    },
  },
  agents: {
    defaults: {
      model: {
        primary: "${OPENCLAW_AGENT_MODEL}",
      },
      models: {
        "anthropic/claude-opus-4-6": { params: { cacheRetention: "long" } },
        "anthropic/claude-sonnet-4-5": { params: { cacheRetention: "long" } },
        "openai/gpt-4.1-mini": {},
        "openai/gpt-4o-mini": {},
        "google/gemini-2.0-flash": {},
      },
    },
  },
  plugins: {
    entries: {
      telegram: {
        enabled: true,
      },
    },
  },
}
EOF
fi

# Substitute env vars in config (OpenClaw may not resolve ${VAR} natively)
export OPENCLAW_CONFIG_PATH="$CONFIG_PATH"
node /start-subst.js 2>/dev/null || true

# Apply safe defaults / migrations if needed.
openclaw doctor --fix >/dev/null 2>&1 || true

# Start the Gateway. We allow unconfigured startup so we can bootstrap via env.
exec openclaw gateway --port "${OPENCLAW_PORT:-18789}" --verbose

