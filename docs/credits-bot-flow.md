# OpenClaw Credits Bot – Current Flow

## Overview

Jab tum **deploy** karte ho (plan select → pay → bot start), **OpenClaw Gateway + credits bot** use hota hai. Bot **OpenClaw** ke through AI models use karta hai (direct API nahi).

## Flow (Step by Step)

### 1. Deploy (Payment ke baad)

```
User → Deploy form (plan, model: claude/gpt/gemini, Telegram token)
     → POST /api/deploy/prepare (PendingDeployment create)
     → Stripe payment
     → Webhook → executeDeployment()
     → runCreditsGatewayContainer (OpenClaw Gateway, Telegram disabled)
     → runCreditsBotContainer (Telegram bot, calls Gateway HTTP API)
```

### 2. Bot start pe (/start)

```
User /start bhejta hai
→ Bot reply: "Hey! I just came online — fresh out of the box..."
```

### 3. Message bhejne pe

```
User message bhejta hai
→ checkCredits() – GET /api/bot/check-credits (APP_URL se)
→ Agar balance 0 → "Balance khatam" bhejo → process.exit(0) (container stop)
→ callOpenClaw() – POST Gateway /v1/chat/completions (OpenClaw use karta hai)
→ deductUsage() – POST /api/bot/deduct-usage
→ ctx.reply(result.text)
```

## AI Error – Possible Causes

| Cause | Fix |
|-------|-----|
| **CLAUDE_API_KEY missing/invalid** | `.env.local` mein `CLAUDE_API_KEY=sk-ant-...` set karo |
| **APP_URL wrong** | Docker container se app reach honi chahiye. `APP_URL=http://host.docker.internal:3000` (Windows/Mac) ya host IP use karo |
| **Balance 0** | Admin Billing → Add payment se credits add karo |
| **Docker not running** | Docker Desktop start karo |

## Debug

Error dekhne ke liye:

```bash
docker logs openclaw-credits-<BOT_ID>
```

Yahan `[OpenClaw credits bot]` ke saath actual error message aayega.
