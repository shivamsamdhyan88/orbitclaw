# OpenClaw System Flow – End-to-End

Yeh document pura flow dikhata hai: user home page se aata hai, Claude/GPT/Gemini choose karta hai, Telegram token deta hai, deploy karta hai, payment karta hai, aur phir bot kaise kaam karta hai – credits, deployment, sab kuch ek flow mein.

---

## 1. Pura Flow (High Level)

```mermaid
flowchart TB
    subgraph UserJourney [User Journey]
        A1[User Home Page]
        A2[Plan Select]
        A3[Model Select: Claude/GPT/Gemini]
        A4[Telegram Token]
        A5[Deploy Click]
        A6[Payment Page]
        A7[Stripe Checkout]
        A8[Success]
    end

    subgraph Backend [Backend]
        B1[Prepare API]
        B2[Stripe Webhook]
        B3[ExecuteDeployment]
        B4[Docker Containers]
    end

    subgraph Runtime [Runtime]
        R1[Credits Bot]
        R2[OpenClaw Gateway]
        R3[Claude/GPT/Gemini]
    end

    A1 --> A2 --> A3 --> A4 --> A5
    A5 --> B1
    B1 --> A6
    A6 --> A7
    A7 --> B2
    B2 --> B3
    B3 --> B4
    B4 --> R1
    R1 --> R2
    R2 --> R3
    B3 --> A8
```

---

## 2. Step-by-Step: User Home Page se Bot Tak

### Step 1: Home Page Load

```mermaid
flowchart LR
    Home[Home Page]
    API[GET /api/plans]
    DB[(Plan Table)]
    Admin[Admin Plans Config]

    Admin -->|creates/edits| DB
    Home -->|fetch| API
    API -->|reads| DB
    API -->|returns| Home
```

- **Plans** – Admin ne jo plans create kiye (Starter, Pro, etc.) woh DB mein hain
- **GET /api/plans** – Active plans return karta hai
- User ko dropdown mein plans dikhte hain

### Step 2: User Select Karta Hai

| Selection | Kya hota hai |
|-----------|--------------|
| **Plan** | Plan ID (e.g. Starter) – price, credits decide karta hai |
| **Model** | `claude` / `gpt` / `gemini` – kaunsa AI use hoga |
| **Channel** | `telegram` (abhi sirf yeh) |
| **Telegram Token** | @BotFather se mila token – bot ke liye |

**Model ka impact:**
- **Claude** → API key from Admin Providers (anthropic) ya fallback `CLAUDE_API_KEY` in .env
- **GPT** → API key from Admin Providers (openai) ya fallback `OPENAI_API_KEY` in .env
- **Gemini** → API key from Admin Providers (google) ya fallback `GEMINI_API_KEY` in .env

### Step 3: Deploy Click

```mermaid
sequenceDiagram
    participant User
    participant Home
    participant Prepare
    participant Payment
    participant Stripe

    User->>Home: Deploy click
    Home->>Prepare: POST /api/deploy/prepare
    Note over Prepare: planId, defaultModel, telegramBotToken
    Prepare->>Prepare: PendingDeployment create
    Prepare->>Prepare: Invoice create (pending)
    Prepare->>Home: pendingDeploymentId
    Home->>Payment: Redirect /deploy/payment?pending=...
    Payment->>Stripe: Stripe Checkout (auto or manual)
```

**Prepare API:**
- PendingDeployment create (userId, planId, selectedModel, telegramBotTokenEnc)
- Invoice create (status: pending)
- Returns `pendingDeploymentId`

### Step 4: Payment

```mermaid
flowchart TB
    Payment[Payment Page]
    Checkout[POST /api/stripe/checkout-deployment]
    Stripe[Stripe Checkout]
    Webhook[Stripe Webhook]

    Payment -->|pendingDeploymentId| Checkout
    Checkout -->|create session| Stripe
    Stripe -->|User pays| User
    Stripe -->|checkout.session.completed| Webhook
    Webhook -->|executeDeployment| Deploy
```

**Checkout metadata:**
- `type: "deployment"`
- `pendingDeploymentId: "..."`

**Webhook:**
- `metadata.type === "deployment"` → `executeDeployment(pendingDeploymentId)`

### Step 5: Execute Deployment

```mermaid
flowchart TB
    subgraph Execute [executeDeployment]
        E1[Get PendingDeployment]
        E2[Decrypt Telegram Token]
        E3[Get Model Config]
        E4[Create Bot]
        E5[Run Gateway Container]
        E6[Run Credits Bot Container]
        E7[Grant Plan Credits]
        E8[Update Status]
    end

    E1 --> E2 --> E3 --> E4 --> E5 --> E6 --> E7 --> E8
```

**Details:**
- **Bot record** – ownerId, selectedModel, telegramBotTokenEnc, apiSecret
- **Model config** – `getModelConfigFromDB()` fetches API keys from AIProvider (Admin Providers), fallback to .env
- **Gateway container** – `openclaw-gateway-{botId}` – OpenClaw, model config, API keys
- **Credits bot container** – `openclaw-credits-{botId}` – Telegram, APP_URL, BOT_ID, BOT_SECRET, Gateway URL
- **Plan credits** – `plan.aiCredits` user ke UserAICredits mein add

### Step 6: Bot Runtime (Message Flow)

```mermaid
sequenceDiagram
    participant User
    participant Telegram
    participant CreditsBot
    participant AppAPI
    participant Gateway
    participant AI

    User->>Telegram: Message
    Telegram->>CreditsBot: Message received
    CreditsBot->>AppAPI: GET /api/bot/check-credits
    Note over AppAPI: X-Bot-Id, X-Bot-Secret
    AppAPI->>CreditsBot: allowed / credits

    alt credits <= 0
        CreditsBot->>User: "Insufficient credits. Please add credits to continue using the bot."
        CreditsBot->>CreditsBot: process.exit(0)
    else credits > 0
        CreditsBot->>Gateway: POST /v1/chat/completions
        Gateway->>AI: Model call (Claude/GPT/Gemini)
        AI->>Gateway: Response + usage
        Gateway->>CreditsBot: Text + tokens
        CreditsBot->>AppAPI: POST /api/bot/deduct-usage
        CreditsBot->>User: Reply
    end
```

---

## 3. Credits System

```mermaid
flowchart LR
    subgraph CreditsFlow [Credits Flow]
        C1[UserAICredits]
        C2[check-credits]
        C3[ deduct-usage]
        C4[ModelCreditConfig]
    end

    C1 -->|balance| C2
    C2 -->|allowed| CreditsBot
    CreditsBot -->|tokens| C3
    C4 -->|pricing| C3
    C3 -->|decrement| C1
```

- **1 USD = 1000 credits**
- **ModelCreditConfig** – per-model pricing (input/output per 1K tokens)
- **Admin Add Payment** – Billing page se user ke balance mein credits add

---

## 4. API Keys Flow (Admin → Deploy → Containers)

```mermaid
flowchart LR
    Admin[Admin Providers Page]
    DB[(AIProvider)]
    Deploy[executeDeployment]
    Gateway[OpenClaw Gateway]
    CreditsBot[Credits Bot]

    Admin -->|save apiKeyEnc| DB
    Deploy -->|fetch keys| DB
    Deploy -->|pass env vars| Gateway
    Deploy -->|pass model config| CreditsBot
    CreditsBot -->|HTTP| Gateway
    Gateway -->|API keys| AI[Claude/GPT/Gemini]
```

- **Admin Providers page** – Settings → Providers se API keys set (OpenAI, Anthropic, Google)
- **Storage** – Keys DB mein `apiKeyEnc` (base64) store hoti hain
- **Deploy time** – `getModelConfigFromDB()` server-side fetch karta hai, containers ko env vars ke through pass
- **Gateway** – API keys env vars se milti hain; Credits Bot Gateway ko HTTP se call karta hai

### Auto-Restart on Key Update

Jab Admin Providers page se key update hoti hai, us provider ke saare running gateways automatically restart ho jate hain (naye keys apply).

```mermaid
flowchart LR
    Admin[Admin Save Key]
    API[POST /api/admin/providers]
    DB[(AIProvider)]
    Restart[restartGatewaysForProvider]
    Gateways[Gateway Containers]

    Admin --> API
    API -->|upsert| DB
    API -->|call| Restart
    Restart -->|stop + start with new keys| Gateways
```

- **Trigger** – POST /api/admin/providers jab `apiKeyEnc` present ho
- **restartGatewaysForProvider** – us provider ke saare running bots ke gateways stop karke naye keys ke saath start
- **Credits Bot** – same rehta hai; sirf Gateway restart hota hai

---

## 5. Data Flow Summary

| Stage | Data |
|-------|------|
| Home page | Plan (from DB), Model (claude/gpt/gemini), Telegram token |
| Prepare | PendingDeployment (planId, selectedModel, telegramBotTokenEnc) |
| Payment | Stripe session, metadata.pendingDeploymentId |
| Execute | Bot record, apiSecret, container env (Gateway URL, token, model) |
| Runtime | check-credits → deduct-usage, Gateway → AI |

---

## 6. Ek Bot ka Flow (Per-Bot)

Yeh section ek single bot ke liye pura flow dikhata hai – deploy se message tak, aur uske loopholes.

### 6.1 Bot Lifecycle (Deploy se Runtime tak)

```mermaid
flowchart TB
    subgraph Deploy [Deploy Time]
        D1[executeDeployment]
        D2[Bot Record Create]
        D3[Gateway Container Start]
        D4[Credits Bot Container Start]
    end

    subgraph Runtime [Runtime]
        R1[User Message]
        R2[check-credits]
        R3[Gateway Call]
        R4[deduct-usage]
        R5[Reply]
    end

    D1 --> D2 --> D3 --> D4
    D4 -->|waits| R1
    R1 --> R2
    R2 -->|allowed| R3
    R3 --> R4
    R4 --> R5
```

### 6.2 Message Flow (User Message → Reply)

```mermaid
flowchart LR
    subgraph User [User]
        U1[Telegram Message]
    end

    subgraph CreditsBot [Credits Bot Container]
        B1[Receive Message]
        B2[checkCredits]
        B3[callOpenClaw]
        B4[deductUsage]
        B5[Reply]
    end

    subgraph AppAPI [App API]
        A1[GET check-credits]
        A2[POST deduct-usage]
    end

    subgraph Gateway [OpenClaw Gateway]
        G1[POST chat/completions]
    end

    subgraph AI [AI Provider]
        AI1[Claude/GPT/Gemini]
    end

    U1 --> B1
    B1 --> B2
    B2 -->|X-Bot-Id, X-Bot-Secret| A1
    A1 -->|allowed/credits| B2
    B2 --> B3
    B3 -->|Bearer token| G1
    G1 --> AI1
    AI1 --> G1
    G1 -->|text + usage| B3
    B3 --> B4
    B4 -->|modelId, tokens| A2
    A2 --> B4
    B4 --> B5
    B5 --> U1
```

**Step-by-step (openclaw-credits-bot/index.js):**

| Step | Action | Data |
|------|--------|------|
| 1 | User Telegram pe message bhejta hai | Text |
| 2 | Bot `checkCredits()` call karta hai | GET /api/bot/check-credits, headers: X-Bot-Id, X-Bot-Secret |
| 3 | App API `verifyBotApiAuth` → UserAICredits fetch | allowed, credits |
| 4 | Agar credits <= 0 | "Balance khatam" reply, process.exit(0) |
| 5 | Agar credits > 0 | `callOpenClaw(text)` – Gateway ko POST |
| 6 | Gateway OpenClaw chalata hai, AI se response leta hai | text, inputTokens, outputTokens, modelId |
| 7 | Bot `deductUsage()` call karta hai | POST /api/bot/deduct-usage, body: modelId, tokens |
| 8 | App API ModelCreditConfig se price nikalta hai, UserAICredits decrement | deducted, newCredits |
| 9 | Bot user ko reply bhejta hai | result.text (max 3500 chars) |

### 6.3 Bot-Specific Loopholes (Discussion)

| # | Loophole | Risk | Current Mitigation |
|---|----------|------|--------------------|
| 1 | **Race: check-credits pass, deduct fail** | User ne message bheja, check-credits allowed, lekin deduct se pehle koi aur request ne credits khatam kar diye. Deduct pe negative balance? | deduct-usage mein `Math.max(0, currentCredits - creditsToDeduct)` – negative nahi hota. Lekin user ne AI response le liya, deduct 0 ho sakta hai (credits kam the). | **Partial.** Credits kam hone pe bhi AI call ho jati hai, deduct 0 return karega – user ko "free" response mil sakta hai. **Fix:** Gateway call se pehle credits "reserve" karo (soft lock), phir deduct pe confirm. |
| 2 | **Model not in ModelCreditConfig** | Gateway ne naya model use kiya (e.g. claude-opus-4.5), Admin ne ModelCreditConfig mein add nahi kiya | deduct-usage fallback use karta hai: $0.003/1k input, $0.015/1k output. Undercharge/overcharge ho sakta hai. | Fallback hai, lekin Admin ko saare models add karne chahiye. |
| 3 | **Gateway down** | Gateway container crash/stop ho gaya | Bot ko "AI error. Please try again." – user ko generic error. | Gateway restart (Docker) ya restartGatewaysForProvider. Manual intervention. |
| 4 | **Reply truncation** | `result.text.slice(0, 3500)` – long response cut | User ko incomplete reply. Credits full deduct ho jate hain. | By design – Telegram message limit. Consider chunking. |
| 5 | **process.exit before deduct** | Gateway call success, lekin deduct call se pehle crash | User ne reply le liya, credits deduct nahi hue. Free usage. | Low probability. Bot single-threaded, sequential. |
| 6 | **Gateway token leak** | OPENCLAW_GATEWAY_TOKEN container env mein – koi inspect kare | Same network pe koi container Gateway ko direct call kar sakta hai. | Containers isolated network (openclaw-net-{botId}). Sirf Credits Bot + Gateway same network. |

---

## 7. Component Map (Reference)

| Component | Path | Role |
|-----------|------|------|
| Home page | app/page.tsx | Plan/model/token select, deploy trigger |
| Prepare | app/api/deploy/prepare/route.ts | PendingDeployment create |
| Checkout | app/api/stripe/checkout-deployment/route.ts | Stripe session |
| Webhook | app/api/stripe/webhook/route.ts | executeDeployment call |
| Execute | lib/deploy-execute.ts | Bot + containers + credits |
| Model config | lib/get-model-config.ts | AIProvider se keys fetch, fallback .env |
| Restart gateways | lib/restart-gateway-for-provider.ts | Key update pe gateways restart |
| Restart credits bots | lib/restart-credits-bots-for-user.ts | Credit top-up pe stopped bots restart |
| Gateway | openclaw-gateway/ | OpenClaw, AI calls |
| Credits Bot | openclaw-credits-bot/ | Telegram, credits check, Gateway client |
| Bot API | app/api/bot/check-credits, deduct-usage | Credits logic |

---

## 8. Loophole Check Points (Security & Flow)

Yeh points check karte hain ki system secure hai ya koi loophole hai. Har point ke neeche simple explanation aur solution diya gaya hai.

### Verification Report (Last Check)

| Check | Status | Verified |
|-------|--------|----------|
| Auth – Deploy only when logged in | OK | Prepare (L36–39): `getServerSession` → `userId` → 401. Checkout (L15–19): session + userId. Direct Deploy (L50–53): session + email. PayPal capture (L21–24): session + userId. Sab routes `userId` ya `pending.userId` match karte hain. |
| Telegram token plain text? | OK | `sealBotToken` → `lib/crypto-seal.ts` `seal()` – AES-256-GCM (iv + ciphertext + tag). DB format: `iv.ct.tag` base64. Prepare L94, Deploy L110, deploy-execute: sab `sealBotToken` use karte hain. |
| deduct-usage auth | OK | `verifyBotApiAuth` (lib/bot-api-auth.ts): X-Bot-Id + X-Bot-Secret parse → DB se Bot fetch → `apiSecret` strict match. Galat → null → 401. Credits bot (index.js L24–26, L38–41) dono APIs pe headers bhejta hai. |
| check-credits auth | OK | Same `verifyBotApiAuth`. Bina valid Bot ID + Secret 401. |
| Stripe webhook fake? | OK | L26–34: `constructEvent(body, sig, webhookSecret)`. No sig → 400. Invalid sig → 400. Sirf Stripe signed webhooks process. |
| PayPal capture | OK | Session verify. `pending` fetch `userId` ke saath – sirf apna pending capture kar sakta hai. Payment PayPal API se verify (`capturePayPalOrder`). |

---

### 1. Auth – Kya sirf logged-in user hi deploy kar sakta hai?

**Kya check karna hai:** Prepare, checkout, webhook – kya in sab mein session/userId verify hota hai? Koi bina login ke deploy na kar paye.

**Solution (implemented):**
- **Prepare** (`/api/deploy/prepare`): `getServerSession` se session check. Agar `userId` nahi mila to 401 Unauthorized.
- **Checkout** (`/api/stripe/checkout-deployment`): Same – session + userId verify. PendingDeployment sirf usi user ka fetch hota hai jiska `userId` match kare.
- **Webhook**: Stripe signature verify hota hai (next point). Webhook ke andar `pendingDeploymentId` use hota hai – jo Prepare ne create kiya tha (logged-in user ke liye).

---

### 2. Token – Telegram bot token DB mein plain text mein to nahi?

**Kya check karna hai:** Telegram bot token DB mein plain text mein to nahi? Agar DB leak ho to token expose ho sakta hai.

**Flow (verified):**
- Prepare/Deploy: `sealBotToken(token)` → `lib/crypto-seal.ts` `seal()` – AES-256-GCM encryption (iv + ciphertext + auth tag).
- DB: `telegramBotTokenEnc` = `iv.base64.ciphertext.base64.tag.base64` – encrypted, plain text nahi.
- Deploy: `unsealBotToken()` se decrypt → container ko pass.

**Solution (implemented):**
- **Security risk nahi hai** – token encrypted store hota hai. Key: `APP_ENCRYPTION_KEY` ya `NEXTAUTH_SECRET` (production mein set karo).

---

### 3. Credits – deduct-usage pe koi bhi call kar sakta hai?

**Kya check karna hai:** Agar koi fake Bot ID + Secret bhej de to kya credits kisi aur user se deduct ho jayenge?

**Flow (verified):**
1. Credits Bot container ko deploy time pe `BOT_ID` + `BOT_SECRET` (apiSecret) milta hai.
2. Jab AI response aata hai, bot `POST /api/bot/deduct-usage` call karta hai with `X-Bot-Id` + `X-Bot-Secret` headers.
3. `verifyBotApiAuth()` – headers parse karke DB se Bot fetch karta hai.
4. `bot.apiSecret === secret` check. Agar galat to 401, return.
5. Credits `auth.ownerId` (bot owner) ke UserAICredits se deduct.

**Solution (implemented):**
- `apiSecret` random UUID hai, sirf deploy time pe generate hota hai aur DB + container ko milta hai.
- Koi bhi fake ID/Secret bhejega to DB match nahi karega – 401.

---

### 4. Payment – Stripe webhook fake to nahi?

**Kya check karna hai:** Koi fake POST request bhej kar "payment done" na bata de. Stripe se aaya hua request hi accept karna hai.

**Flow (verified):**
1. Stripe payment complete hone pe `POST /api/stripe/webhook` call karta hai with `stripe-signature` header.
2. `constructEvent(body, sig, webhookSecret)` – HMAC signature verify karta hai.
3. Agar galat signature – exception, 400 return.
4. Valid event pe `metadata.type === "deployment"` → `executeDeployment(pendingDeploymentId)`.

**Solution (implemented):**
- `STRIPE_WEBHOOK_SECRET` Stripe Dashboard se milta hai. Sirf Stripe ke signed webhooks hi process hote hain.

---

### 5. Container – Credits 0 pe bot stop, phir restart?

**Kya check karna hai:** Credits khatam hone pe bot `process.exit(0)` karke stop ho jata hai. User credits add kare to bot phir se kaise chalega?

**Solution (current):**
- Credits 0 pe Credits Bot container `process.exit(0)` karke band ho jata hai (intended).
- **Restart flow:** Abhi manual hai – user ko Admin se ya app se bot "Start" karna padega jab credits add ho jayein.

**Solution (implemented):** Auto-restart on credit top-up – jab user credits add kare (Admin Add Payment, Stripe credit purchase, Stripe subscription credits), `restartCreditsBotsForUser(userId)` call hota hai. Stopped Credits Bot containers automatically restart ho jate hain.

---

### 6. Gateway – API keys kahan se aati hain?

**Kya check karna hai:** Keys .env mein hardcode to nahi? Admin se set + securely fetch?

**Solution (implemented):**
- API keys Admin Panel → Settings → Providers se set hoti hain.
- `getModelConfigFromDB()` – AIProvider table se fetch, deploy/restart time containers ko env vars ke through pass.
- Key update pe `restartGatewaysForProvider()` – us provider ke saare gateways naye keys ke saath restart.

---

## 9. Abhi kya kya karna hai (TODO)

| # | Task | Status |
|---|------|--------|
| 1 | **Auto-restart on credit top-up** – Jab user credits add kare to stopped Credits Bot containers restart | Done |
