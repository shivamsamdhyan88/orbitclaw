import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyBotApiAuth } from "@/lib/bot-api-auth";
import { calculateCreditsForUsage } from "@/lib/credits-usage";

export const dynamic = "force-dynamic";

/**
 * POST /api/bot/deduct-usage
 * Auth: X-Bot-Id, X-Bot-Secret
 * Body: { modelId: string, inputTokens: number, outputTokens: number, reservationId?: string }
 *
 * If reservationId present: settles reservation (adds back over-reserved, deducts under-reserved).
 * If no reservationId: legacy flow - direct deduct.
 */
export async function POST(req: Request) {
  const auth = await verifyBotApiAuth(req);
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: {
    modelId?: string;
    inputTokens?: number;
    outputTokens?: number;
    reservationId?: string;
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
  const inputTokens = Math.max(0, Number(body.inputTokens) || 0);
  const outputTokens = Math.max(0, Number(body.outputTokens) || 0);
  const reservationId = body.reservationId?.trim();

  if (!modelId) {
    return NextResponse.json(
      { error: "modelId required" },
      { status: 400 }
    );
  }

  let { credits: creditsToDeduct, usedFallback } =
    await calculateCreditsForUsage(modelId, inputTokens, outputTokens);

  if (usedFallback) {
    console.warn(
      `[deduct-usage] Model "${modelId}" not in ModelCreditConfig, using fallback pricing`
    );
  }

  // When Gateway/session log return 0 usage, use reservedCredits as fallback
  if (creditsToDeduct <= 0 && reservationId) {
    const reservation = await prisma.creditReservation.findFirst({
      where: {
        id: reservationId,
        userId: auth.ownerId,
        botId: auth.botId,
        status: "active",
      },
      select: { reservedCredits: true },
    });
    if (reservation && reservation.reservedCredits > 0) {
      creditsToDeduct = reservation.reservedCredits;
      console.warn(
        `[deduct-usage] Usage was 0, using reservedCredits fallback: ${creditsToDeduct}`
      );
    }
  }

  if (creditsToDeduct <= 0) {
    return NextResponse.json({ deducted: 0, credits: 0 });
  }

  if (reservationId) {
    // Settle reservation
    const reservation = await prisma.creditReservation.findFirst({
      where: {
        id: reservationId,
        userId: auth.ownerId,
        botId: auth.botId,
        status: "active",
      },
      select: { reservedCredits: true },
    });

    if (!reservation) {
      return NextResponse.json(
        { error: "Reservation not found or already settled/released" },
        { status: 404 }
      );
    }

    const reservedCredits = reservation.reservedCredits;
    const creditsRow = await prisma.userAICredits.findUnique({
      where: { userId: auth.ownerId },
      select: { credits: true },
    });
    const currentCredits = creditsRow?.credits ?? 0;

    let newCredits: number;
    if (creditsToDeduct <= reservedCredits) {
      // Over-reserved: add back the difference
      newCredits = currentCredits + (reservedCredits - creditsToDeduct);
    } else {
      // Under-reserved: deduct the extra
      newCredits = Math.max(0, currentCredits - (creditsToDeduct - reservedCredits));
    }

    await prisma.$transaction([
      prisma.creditReservation.update({
        where: { id: reservationId },
        data: { status: "settled" },
      }),
      prisma.userAICredits.upsert({
        where: { userId: auth.ownerId },
        create: {
          userId: auth.ownerId,
          credits: newCredits,
        },
        update: { credits: newCredits },
      }),
      prisma.aICreditUsage.create({
        data: {
          userId: auth.ownerId,
          botId: auth.botId,
          model: modelId,
          tokensUsed: inputTokens + outputTokens,
          costCents: Math.ceil((creditsToDeduct / 1000) * 100),
        },
      }),
    ]);

    return NextResponse.json({
      deducted: creditsToDeduct,
      credits: newCredits,
    });
  }

  // Legacy flow: no reservation
  const creditsRow = await prisma.userAICredits.findUnique({
    where: { userId: auth.ownerId },
    select: { credits: true },
  });

  const currentCredits = creditsRow?.credits ?? 0;
  const newCredits = Math.max(0, currentCredits - creditsToDeduct);

  await prisma.$transaction([
    prisma.userAICredits.upsert({
      where: { userId: auth.ownerId },
      create: {
        userId: auth.ownerId,
        credits: newCredits,
      },
      update: { credits: newCredits },
    }),
    prisma.aICreditUsage.create({
      data: {
        userId: auth.ownerId,
        botId: auth.botId,
        model: modelId,
        tokensUsed: inputTokens + outputTokens,
        costCents: Math.ceil((creditsToDeduct / 1000) * 100),
      },
    }),
  ]);

  return NextResponse.json({
    deducted: creditsToDeduct,
    credits: newCredits,
  });
}
