# Credit Usage Flow – Per-Request Per-User Tracking

Yeh document credit deduction ka pura flow dikhata hai: usage kahan se aata hai, kaise deduct hota hai, aur profit margin kaise calculate hota hai.

---

## 1. Usage Sources (Fallback Order)

```mermaid
flowchart LR
    subgraph Sources [Usage Sources]
        S1[1. Gateway response]
        S2[2. Session log]
        S3[3. reservedCredits]
    end

    S1 -->|usage.prompt_tokens, completion_tokens| Deduct
    S2 -->|get-latest-usage API| Deduct
    S3 -->|reservedCredits fallback| Deduct
```

| Priority | Source | When Used |
|----------|--------|-----------|
| 1 | Gateway `/v1/chat/completions` response | Jab `usage.prompt_tokens` aur `usage.completion_tokens` return hota hai |
| 2 | Session log (get-latest-usage API) | Jab Gateway usage 0,0 return karta hai – Credits Bot session log se last run ka usage fetch karta hai |
| 3 | reservedCredits | Jab dono above fail – deduct-usage API reservedCredits use karta hai |

---

## 2. End-to-End Flow

```mermaid
flowchart TB
    subgraph User [User]
        U1[Telegram message]
    end

    subgraph CreditsBot [Credits Bot]
        B1[checkCredits]
        B2[reserveCredits]
        B3[callOpenClaw]
        B4{Gateway usage?}
        B5[Use response usage]
        B6[fetchLatestUsage]
        B7[Use session log usage]
        B8[deductUsage]
        B9[Reply]
    end

    subgraph AppAPI [App API]
        A1[check-credits]
        A2[reserve-credits]
        A3[get-latest-usage]
        A4[deduct-usage]
    end

    subgraph Gateway [Gateway]
        G1[Chat completions]
        G2[Write session log]
    end

    U1 --> B1 --> A1
    A1 --> B2 --> A2
    B2 --> B3 --> G1
    G1 --> G2
    B3 --> B4
    B4 -->|yes| B5 --> B8
    B4 -->|no| B6 --> A3
    A3 --> B7 --> B8
    B7 -.->|fail| B8
    B8 --> A4 --> B9 --> U1
```

---

## 3. Session Log Format

Per [docs/references/Concept-internals/usage_tracking.md](references/Concept-internals/usage_tracking.md): `/usage cost` aggregates from OpenClaw session logs.

**Location:** `.runtime/openclaw/<botId>/agents/main/sessions/<sessionId>.jsonl`

**Per-message format** (assistant message):

```json
{
  "type": "message",
  "message": {
    "role": "assistant",
    "usage": {
      "input": 3,
      "output": 93,
      "cacheRead": 0,
      "cacheWrite": 14125,
      "totalTokens": 14221,
      "cost": { "input": 0.000015, "output": 0.002325, "total": 0.09062125 }
    }
  }
}
```

| Field | Meaning |
|-------|---------|
| `input` | prompt_tokens |
| `output` | completion_tokens |
| `cacheRead` | Anthropic cache read tokens |
| `cacheWrite` | Anthropic cache write tokens |
| `totalTokens` | Total |

---

## 4. Profit Margin (ModelCreditConfig)

**Schema** (prisma/schema.prisma):

| Field | Purpose |
|-------|---------|
| `costInputPer1kUsd`, `costOutputPer1kUsd` | API provider cost per 1K tokens |
| `sellingInputPer1kUsd`, `sellingOutputPer1kUsd` | User se charge (selling price) |
| `costPer1kUsd`, `sellingPricePer1kUsd` | Legacy single-rate fallback |

**Formula:**

```
creditsToDeduct = (inputTokens/1000 * sellingInputPer1kUsd + outputTokens/1000 * sellingOutputPer1kUsd) * 1000
profitPer1k = sellingPrice - costPrice
```

**Example:** Claude Opus – cost $3/1M input, sell $4/1M → margin ~25%.

---

## 5. Components Reference

| Component | Location | Role |
|-----------|----------|------|
| get-latest-usage | app/api/bot/get-latest-usage/route.ts | Session log se last run ka usage return karta hai |
| deduct-usage | app/api/bot/deduct-usage/route.ts | Credits deduct, reservedCredits fallback |
| Credits Bot | openclaw-credits-bot/index.js | fetchLatestUsage when Gateway returns 0,0 |

---

## 6. Deployment Note

App ko `.runtime/openclaw/` read access chahiye. Agar Next.js Docker mein chal raha hai:

**docker-compose** (recommended): `docker-compose.yml` mein app service pe volume already configured hai:

```yaml
volumes:
  - ./.runtime:/app/.runtime:ro
```

**Manual docker run:**

```
-v $(pwd)/.runtime:/app/.runtime:ro
```

Ubuntu VM pe: Agent container (Gateway) aur app container dono ko same `.runtime` host path chahiye. Agent write karta hai, app read karta hai.
