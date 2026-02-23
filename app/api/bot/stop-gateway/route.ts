import { NextResponse } from "next/server";
import { verifyBotApiAuth } from "@/lib/bot-api-auth";
import { prisma } from "@/lib/prisma";
import { stopGatewayContainer } from "@/lib/docker-cli";

export const dynamic = "force-dynamic";

/**
 * POST /api/bot/stop-gateway
 * Auth: X-Bot-Id, X-Bot-Secret
 *
 * Stops the Gateway container when balance is 0.
 * Called by Credits Bot watcher when it detects insufficient credits.
 */
export async function POST(req: Request) {
  const auth = await verifyBotApiAuth(req);
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    await stopGatewayContainer(String(auth.botId));
    await prisma.bot.update({
      where: { id: auth.botId },
      data: { status: "stopped" },
    });
    return NextResponse.json({ stopped: true });
  } catch (err) {
    console.error("[stop-gateway]", err);
    return NextResponse.json(
      { error: "Failed to stop gateway" },
      { status: 500 }
    );
  }
}
