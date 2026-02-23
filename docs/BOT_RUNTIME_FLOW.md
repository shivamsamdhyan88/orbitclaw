# Bot Deployment ke Baad – Runtime Flow

Deploy hone ke baad Credits Bot + Gateway containers chalte hain. User Telegram pe message bhejta hai → bot check-credits → Gateway → deduct-usage → reply.

---

## 1. Main Flowchart – Message Flow (Success Path)

```mermaid
flowchart TB
    subgraph User [User]
        U1[Telegram Message]
    end

    subgraph CreditsBot [Credits Bot]
        B1[Receive Message]
        B2[checkCredits]
        B3[reserveCredits]
        B4[callOpenClaw]
        B5[deductUsage]
        B6[Reply to User]
    end

    subgraph AppAPI [App API]
        A1[check-credits]
        A2[reserve-credits]
        A3[deduct-usage]
    end

    subgraph Gateway [OpenClaw Gateway]
        G1[AI Provider]
    end

    U1 --> B1 --> B2
    B2 -->|X-Bot-Id, Secret| A1
    A1 -->|allowed| B2
    B2 --> B3
    B3 -->|modelId, estimated tokens| A2
    A2 -->|reservationId| B3
    B3 --> B4
    B4 --> G1
    G1 -->|text + tokens| B4
    B4 --> B5
    B5 -->|reservationId, modelId, tokens| A3
    A3 --> B5
    B5 --> B6 --> U1
```

---

## 2. Credits Zero Flow

```mermaid
flowchart LR
    B1[checkCredits] --> A1{allowed?}
    A1 -->|no| B2[Reply: Balance khatam]
    B2 --> B3[process.exit]
    B3 --> C1[Container Stop]
```

---

## 3. Error Flow (Gateway / API fail)

```mermaid
flowchart LR
    B1[callOpenClaw / deduct] --> E1[Error]
    E1 --> B2{reservationId?}
    B2 -->|yes| B3[releaseReservation]
    B2 -->|no| B4[Reply: AI error]
    B3 --> B4
```

---

## 4. Step-by-Step Table

| Step | Component | Action |
|------|-----------|--------|
| 1 | User | Telegram pe text bhejta hai |
| 2 | Credits Bot | `checkCredits()` – GET /api/bot/check-credits |
| 3 | App API | verifyBotApiAuth, UserAICredits fetch → allowed/credits |
| 4 | Credits Bot | allowed=false → "Balance khatam" + process.exit(0) |
| 5 | Credits Bot | allowed=true → `reserveCredits(modelId, estInput, estOutput)` – POST /api/bot/reserve-credits |
| 6 | App API | Credits deduct (reserve), CreditReservation create → reservationId |
| 7 | Credits Bot | `callOpenClaw(text)` – Gateway POST (retry 3x on fail) |
| 8 | Gateway | OpenClaw → AI (Claude/GPT/Gemini) → text + usage |
| 9 | Credits Bot | `deductUsage(modelId, tokens, reservationId)` – POST /api/bot/deduct-usage |
| 10 | App API | Settle reservation (add back over-reserved), AICreditUsage create |
| 11 | Credits Bot | `chunkText(result.text)` → multiple `ctx.reply(chunk)` (4096 chars each) |

---

## 5. Components Reference

| Component | Location | Role |
|-----------|----------|------|
| Credits Bot | openclaw-credits-bot/index.js | Telegram listener, checkCredits, reserveCredits, callOpenClaw, deductUsage, chunkText |
| check-credits | app/api/bot/check-credits/route.ts | Auth + UserAICredits check |
| reserve-credits | app/api/bot/reserve-credits/route.ts | Auth + credits reserve (before Gateway) |
| release-reservation | app/api/bot/release-reservation/route.ts | Release reserved credits on error |
| deduct-usage | app/api/bot/deduct-usage/route.ts | Auth + settle reservation or direct deduct |
| Gateway | openclaw-gateway/ | OpenClaw, AI calls |

---

## 6. Loopholes (Bot-Specific)

| # | Loophole | Risk | Mitigation |
|---|----------|------|------------|
| 1 | **Race condition** | check-credits pass, lekin deduct se pehle credits khatam → user ko free AI response mil sakta hai | **Fixed:** reserve-credits API – Gateway call se pehle credits reserve, deduct pe settle |
| 2 | **Model not in config** | Naya model use hua, Admin ne ModelCreditConfig mein add nahi kiya → fallback pricing ($0.003/$0.015 per 1k) | **Fixed:** deduct-usage console.warn when using fallback; Admin ko saare models add karne chahiye |
| 3 | **Gateway down** | Gateway crash → user ko sirf generic "AI error. Please try again." | **Fixed:** callOpenClaw retry 3x (2s delay) before failing |
| 4 | **Reply truncation** | `slice(0, 3500)` – long reply cut, lekin full credits deduct | **Fixed:** chunkText() – long replies split into multiple Telegram messages (4096 chars each) |
| 5 | **Crash before deduct** | Gateway success, lekin deduct call se pehle bot crash → reply mil gaya, credits deduct nahi hue | **Fixed:** reserve-credits pehle deduct karta hai – crash pe bhi credits already reserved |
| 6 | **Gateway token leak** | OPENCLAW_GATEWAY_TOKEN container env mein – same network pe koi direct Gateway call kar sakta hai | **Mitigated:** Each bot has isolated Docker network (openclaw-net-{botId}) – sirf Gateway + Credits Bot same network |

---

## 7. Known Issues and Fixes

| Issue | Error / Symptom | Fix |
|-------|-----------------|-----|
| TELEGRAM_BOT_TOKEN missing | `Missing env var "TELEGRAM_BOT_TOKEN"` in Gateway logs | Gateway container ko `TELEGRAM_BOT_TOKEN=` pass; start.sh mein CREDITS_MODE pe config force overwrite |
| Token edit | User token change nahi kar sakta | POST /api/app/bot/update-token – sirf Credits Bot recreate, Gateway untouched |
| Invalid token | Deploy/edit pe galat token | Telegram getMe API se verify (deploy + edit dono time) |

---

## 8. Token Edit Flow

```mermaid
flowchart LR
    U1[User: New token] --> A1[POST update-token]
    A1 --> A2[getMe verify]
    A2 --> A3[seal + Update DB]
    A3 --> A4[Remove Credits Bot only]
    A4 --> A5[Read gateway token file]
    A5 --> A6[Create new Credits Bot]
    A6 --> D1[Gateway untouched]
```

---

## 9. Docker Resource Limits (Plan-Based)

| Event | Action |
|-------|--------|
| Plan purchase | Deploy pe `--memory={plan.ramGb}g`, `--cpus={plan.vCpu}` containers ko |
| Plan upgrade | Bot.planId update + containers recreate → naye limits apply |

Har bot apne Plan ke ramGb aur vCpu use karta hai – ek user ka heavy usage dusre ko affect nahi karta.
