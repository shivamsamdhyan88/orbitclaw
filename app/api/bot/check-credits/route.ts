import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyBotApiAuth } from "@/lib/bot-api-auth";

export const dynamic = "force-dynamic";

const LOW_CREDITS_THRESHOLD = 100; // Warn when below this

/**
 * GET /api/bot/check-credits
 * Auth: X-Bot-Id, X-Bot-Secret (or Authorization: Bearer <secret>)
 * Returns: { allowed: boolean, credits: number, message?: string }
 */
export async function GET(req: Request) {
  const auth = await verifyBotApiAuth(req);
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const creditsRow = await prisma.userAICredits.findUnique({
    where: { userId: auth.ownerId },
    select: { credits: true },
  });

  const credits = creditsRow?.credits ?? 0;

  if (credits <= 0) {
    return NextResponse.json({
      allowed: false,
      credits: 0,
      message:
        "Balance khatam ho gaya hai. Recharge karo tabhi OpenClaw use kar payega.",
    });
  }

  return NextResponse.json({
    allowed: true,
    credits,
    message:
      credits < LOW_CREDITS_THRESHOLD
        ? `Balance low: ${credits} credits. Recharge recommended.`
        : undefined,
  });
}
