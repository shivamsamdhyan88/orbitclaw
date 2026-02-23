# OpenClaw Infrastructure

## Overview

OpenClaw deploys Telegram bots that use AI (Claude, GPT, Gemini). Each bot runs in a Docker container with **credit limits** — users must have sufficient balance to use the bot.

## Architecture

```
┌─────────────────┐     ┌──────────────────┐     ┌─────────────────┐
│  Telegram User  │────▶│  Credits Bot      │────▶│  OpenClaw App    │
│                 │     │  (Docker)         │     │  (Next.js API)   │
└─────────────────┘     └──────────────────┘     └─────────────────┘
        │                         │                        │
        │                         │  1. Check credits       │
        │                         │  GET /api/bot/check    │
        │                         │◀───────────────────────┤
        │                         │                        │
        │                         │  2. Call AI (Anthropic │
        │                         │     / OpenAI / Google) │
        │                         │                        │
        │                         │  3. Deduct usage       │
        │                         │  POST /api/bot/deduct  │
        │                         │───────────────────────▶│
        │                         │                        │
        │◀────────────────────────│  Reply to user         │
        │                         │                        │
```

## Flow

1. **User sends message** → Telegram delivers to bot container (long polling).
2. **Bot checks credits** → `GET /api/bot/check-credits` with `X-Bot-Id` + `X-Bot-Secret`.
3. **If balance ≤ 0** → Bot replies: *"Balance khatam ho gaya hai. Recharge karo tabhi OpenClaw use kar payega."*
4. **If balance > 0** → Bot calls AI provider (Anthropic/OpenAI/Google).
5. **After AI response** → Bot calls `POST /api/bot/deduct-usage` with tokens.
6. **Bot replies** → Sends AI response to user.

## Components

### 1. Credits Bot (`openclaw-credits-bot/`)

- **Telegraf**-based Telegram bot
- Runs in Docker: `openclaw-credits-{botId}`
- Env: `TELEGRAM_BOT_TOKEN`, `APP_URL`, `BOT_ID`, `BOT_SECRET`, `SELECTED_MODEL`, API keys
- Supports: Claude, GPT, Gemini

### 2. API Routes

| Route | Method | Auth | Purpose |
|-------|--------|------|---------|
| `/api/bot/check-credits` | GET | X-Bot-Id, X-Bot-Secret | Returns `{ allowed, credits, message? }` |
| `/api/bot/deduct-usage` | POST | X-Bot-Id, X-Bot-Secret | Body: `{ modelId, inputTokens, outputTokens }` — deducts credits |

### 3. Deploy Flow (`lib/deploy-execute.ts`)

1. Create `Bot` record with `apiSecret`
2. Build `openclaw-credits-bot:local` image
3. Run container with `APP_URL`, `BOT_ID`, `BOT_SECRET`, model config
4. Upsert `UserAICredits` with plan credits

### 4. Credit Calculation

- **1 USD = 1000 credits**
- `ModelCreditConfig` stores per-model pricing (input/output per 1K tokens)
- `tokensToCredits()` in `lib/credits.ts` computes deduction

## Environment

| Variable | Required | Description |
|----------|----------|-------------|
| `APP_URL` | Yes | Base URL for API (e.g. `https://app.openclaw.ai`) |
| `CREDITS_BOT_IMAGE` | No | Default: `openclaw-credits-bot:local` |
| `ANTHROPIC_API_KEY` | For Claude | |
| `OPENAI_API_KEY` | For GPT | |
| `GEMINI_API_KEY` | For Gemini | |
| `DATABASE_URL` | Yes | PostgreSQL |

## Why Not OpenClaw Gateway?

- OpenClaw Gateway has no pre-message hooks for credit checks.
- Webhooks are for *incoming* triggers, not for intercepting each Telegram message.
- Our credits bot is a custom flow: check → AI → deduct.

## Admin Bot Actions

- **Pause/Stop** → `docker stop`
- **Resume** → `docker start`
- **Restart** → `docker restart`
- **Delete** → `docker rm -f` + delete Bot record
