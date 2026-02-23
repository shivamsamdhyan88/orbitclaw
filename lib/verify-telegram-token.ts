/**
 * Verify Telegram bot token via getMe API.
 * Returns true if token is valid, false otherwise.
 */
export async function verifyTelegramToken(token: string): Promise<boolean> {
  const t = token?.trim();
  if (!t || t.length < 20) return false;
  try {
    const res = await fetch(`https://api.telegram.org/bot${t}/getMe`, {
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) return false;
    const data = (await res.json()) as { ok?: boolean };
    return data?.ok === true;
  } catch {
    return false;
  }
}
