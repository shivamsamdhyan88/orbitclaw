import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyBotApiAuth } from "@/lib/bot-api-auth";
import { calculateCreditsForUsage } from "@/lib/credits-usage";

export const dynamic = "force-dynamic";

/**
 * POST /api/bot/reserve-credits
 * Auth: X-Bot-Id, X-Bot-Secret
 * Body: { modelId: string, estimatedInputTokens: number, estimatedOutputTokens: number }
 * Returns: { reservationId: string, reservedCredits: number } or error
 *
 * Deducts estimated credits before Gateway call to prevent race condition.
 * Bot must call deduct-usage with reservationId to settle, or release-reservation on error.
 */
export async function POST(req: Request) {
  const auth = await verifyBotApiAuth(req);
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: {
    modelId?: string;
    estimatedInputTokens?: number;
    estimatedOutputTokens?: number;
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON body" },
      { status: 400 }
    );
  }

  const modelId = body.modelId?.trim();
  const estimatedInput = Math.max(0, Number(body.estimatedInputTokens) || 0);
  const estimatedOutput = Math.max(0, Number(body.estimatedOutputTokens) || 0);

  if (!modelId) {
    return NextResponse.json(
      { error: "modelId required" },
      { status: 400 }
    );
  }

  const { credits: reservedCredits } = await calculateCreditsForUsage(
    modelId,
    estimatedInput,
    estimatedOutput
  );

  if (reservedCredits <= 0) {
    return NextResponse.json({
      reservationId: null,
      reservedCredits: 0,
    });
  }

  // Release abandoned reservations (> 10 min old) for this user
  const cutoff = new Date(Date.now() - 10 * 60 * 1000);
  const abandoned = await prisma.creditReservation.findMany({
    where: {
      userId: auth.ownerId,
      status: "active",
      createdAt: { lt: cutoff },
    },
    select: { id: true, reservedCredits: true },
  });
  if (abandoned.length > 0) {
    const totalReleased = abandoned.reduce((s, r) => s + r.reservedCredits, 0);
    await prisma.$transaction([
      ...abandoned.map((r) =>
        prisma.creditReservation.update({
          where: { id: r.id },
          data: { status: "released" },
        })
      ),
      prisma.userAICredits.upsert({
        where: { userId: auth.ownerId },
        create: {
          userId: auth.ownerId,
          credits: totalReleased,
        },
        update: { credits: { increment: totalReleased } },
      }),
    ]);
  }

  const creditsRow = await prisma.userAICredits.findUnique({
    where: { userId: auth.ownerId },
    select: { credits: true },
  });

  const currentCredits = creditsRow?.credits ?? 0;
  if (currentCredits < reservedCredits) {
    return NextResponse.json(
      {
        error: "Insufficient credits",
        credits: currentCredits,
        required: reservedCredits,
      },
      { status: 402 }
    );
  }

  const newCredits = currentCredits - reservedCredits;

  const [reservation] = await prisma.$transaction([
    prisma.creditReservation.create({
      data: {
        userId: auth.ownerId,
        botId: auth.botId,
        reservedCredits,
        status: "active",
      },
      select: { id: true },
    }),
    prisma.userAICredits.upsert({
      where: { userId: auth.ownerId },
      create: {
        userId: auth.ownerId,
        credits: newCredits,
      },
      update: { credits: newCredits },
    }),
  ]);

  return NextResponse.json({
    reservationId: reservation.id,
    reservedCredits,
    credits: newCredits,
  });
}
