import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const WATCHER_SECRET = process.env.CREDITS_WATCHER_SECRET;

/**
 * GET /api/bot/list-bots-for-watcher
 * Auth: X-Credits-Watcher-Secret (must match CREDITS_WATCHER_SECRET)
 *
 * Returns running bots with credentials for the single Credits Watcher.
 */
export async function GET(req: Request) {
  const secret = req.headers.get("x-credits-watcher-secret");
  if (!WATCHER_SECRET || secret !== WATCHER_SECRET) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const bots = await prisma.bot.findMany({
    where: {
      status: "running",
      containerId: { not: null },
      apiSecret: { not: null },
    },
    select: { id: true, apiSecret: true },
  });

  return NextResponse.json({
    bots: bots.map((b) => ({ id: b.id, apiSecret: b.apiSecret })),
  });
}
