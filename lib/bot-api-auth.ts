import { prisma } from "@/lib/prisma";

/**
 * Verify bot API auth from headers.
 * Expects X-Bot-Id and X-Bot-Secret (or Authorization: Bearer <secret> with X-Bot-Id).
 */
export async function verifyBotApiAuth(req: Request): Promise<{
  botId: number;
  ownerId: number;
} | null> {
  const botIdHeader = req.headers.get("x-bot-id");
  const botSecretHeader = req.headers.get("x-bot-secret");
  const authHeader = req.headers.get("authorization");

  const botId = botIdHeader ? parseInt(botIdHeader, 10) : NaN;
  if (!Number.isFinite(botId)) return null;

  let secret: string | null = botSecretHeader;
  if (!secret && authHeader?.startsWith("Bearer ")) {
    secret = authHeader.slice(7).trim();
  }
  if (!secret) return null;

  const bot = await prisma.bot.findUnique({
    where: { id: botId },
    select: { id: true, ownerId: true, apiSecret: true },
  });
  if (!bot || bot.apiSecret !== secret) return null;

  return { botId: bot.id, ownerId: bot.ownerId };
}
