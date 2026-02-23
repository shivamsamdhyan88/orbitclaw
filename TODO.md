# TODO – Deploy Fix + Token Edit + Loopholes

## 8. Docker Resource Limits (Plan-Based)

**Flow:** Plan purchase → limits lagenge. Plan upgrade → limits update.

- [x] **prisma/schema.prisma** – Bot model mein add: `planId String?` (Plan se link)
- [x] **lib/docker-cli.ts** – `runCreditsGatewayContainer`, `runCreditsBotContainer` mein add: `--memory={ramGb}g`, `--cpus={vCpu}` (Plan se)
- [x] **lib/deploy-execute.ts** – Bot create pe `planId: pending.planId`, docker run pe `ramGb`, `vCpu` pass
- [x] **lib/recreate-credits-bot.ts** – Recreate pe bhi Plan limits use
- [ ] **Plan upgrade flow** – Jab user higher plan le, Bot.planId update + containers recreate (new limits apply)

---

## 7. Docs

- [x] **docs/BOT_RUNTIME_FLOW.md** – Add: TELEGRAM fix, token edit flow, Docker limits, known issues

---

## 6. Loophole Fixes (Sab)

- [x] Gateway token file permissions 600 (lib/gateway-token.ts)
- [x] Gateway token file missing → fallback recreate both (lib/recreate-credits-bot.ts)
- [x] Token format validation + **Telegram getMe verify** (deploy + edit dono time)
- [x] Rate limit on token update (1 per 2 min per bot)

---

## 5. UI – Edit Token

- [x] **app/app/bot/ui.tsx** – "Edit token" button (jab bot exist kare)
- [x] Modal: new token input + "Update" button
- [x] Call `POST /api/app/bot/update-token`
- [x] Success/error message

---

## 4. Update-Token API

- [x] **app/api/app/bot/update-token/route.ts** (new):
  - Auth: getServerSession
  - Body: `{ botId, newTelegramToken }`
  - **Telegram getMe API se verify** (invalid token → 400)
  - sealBotToken + Update Bot.telegramBotTokenEnc
  - Call `recreateCreditsBotOnly`
  - Rate limit (1 update per 2 min per bot)

---

## 3. Recreate Sirf Credits Bot (Gateway Touch Mat)

- [x] **lib/docker-cli.ts** – Add `removeCreditsBotContainerOnly(containerId)`
- [x] **lib/recreate-credits-bot.ts** (new) – `recreateCreditsBotOnly(botId, telegramToken)`:
  - Read gateway token from file
  - File missing → fallback: recreate both (Gateway + Credits Bot)
  - Remove Credits Bot container
  - `runCreditsBotContainer` with new token + Plan limits

---

## 2. Gateway Token Persist

- [x] **lib/gateway-token.ts** (new) – `writeGatewayToken(botId, token)`, `readGatewayToken(botId)` – file permissions 600
- [x] **lib/deploy-execute.ts** – Gateway create ke baad `writeGatewayToken(bot.id, gatewayToken)` call

---

## 1. Deploy Fix (Gateway TELEGRAM_BOT_TOKEN Error)

- [x] **lib/docker-cli.ts** – `runCreditsGatewayContainer` envArgs: `-e TELEGRAM_BOT_TOKEN=`
- [x] **openclaw-gateway/start.sh** – CREDITS_MODE=true pe config force overwrite

---

## Telegram getMe Verification (Deploy + Edit)

- [x] **lib/verify-telegram-token.ts** (new) – `verifyTelegramToken(token): Promise<boolean>` – GET https://api.telegram.org/bot{token}/getMe
- [x] **Deploy:** prepare + direct deploy route – token verify before seal (invalid → 400)
- [x] **Edit:** update-token API – token verify before seal (invalid → 400)
