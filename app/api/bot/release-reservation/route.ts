import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyBotApiAuth } from "@/lib/bot-api-auth";

export const dynamic = "force-dynamic";

/**
 * POST /api/bot/release-reservation
 * Auth: X-Bot-Id, X-Bot-Secret
 * Body: { reservationId: string }
 *
 * Releases reserved credits back to user (e.g. when Gateway call fails).
 */
export async function POST(req: Request) {
  const auth = await verifyBotApiAuth(req);
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: { reservationId?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON body" },
      { status: 400 }
    );
  }

  const reservationId = body.reservationId?.trim();
  if (!reservationId) {
    return NextResponse.json(
      { error: "reservationId required" },
      { status: 400 }
    );
  }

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

  await prisma.$transaction([
    prisma.creditReservation.update({
      where: { id: reservationId },
      data: { status: "released" },
    }),
    prisma.userAICredits.upsert({
      where: { userId: auth.ownerId },
      create: {
        userId: auth.ownerId,
        credits: reservation.reservedCredits,
      },
      update: {
        credits: { increment: reservation.reservedCredits },
      },
    }),
  ]);

  return NextResponse.json({
    released: reservation.reservedCredits,
  });
}
