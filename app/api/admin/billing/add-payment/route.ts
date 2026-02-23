import { NextResponse } from "next/server";
import { getAdminEmailFromRequest } from "@/lib/admin-guard";
import { prisma } from "@/lib/prisma";
import { restartCreditsBotsForUser } from "@/lib/restart-credits-bots-for-user";

export const runtime = "nodejs";

/** 1 USD = 1000 credits */
const CREDITS_PER_USD = 1000;

type Body = {
  userEmail: string;
  amountUsd: number;
  paymentMethod: string;
};

export async function POST(req: Request) {
  const email = await getAdminEmailFromRequest();
  if (!email) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let body: Body;
  try {
    body = (await req.json()) as Body;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const userEmail = (body.userEmail || "").trim().toLowerCase();
  const amountUsd = Number(body.amountUsd) || 0;
  const paymentMethod = (body.paymentMethod || "manual").trim() || "manual";

  if (!userEmail) {
    return NextResponse.json({ error: "User email is required" }, { status: 400 });
  }
  if (amountUsd <= 0) {
    return NextResponse.json({ error: "Amount must be greater than 0" }, { status: 400 });
  }

  const user = await prisma.user.findUnique({
    where: { email: userEmail },
    select: { id: true, email: true },
  });
  if (!user) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  const creditsToAdd = Math.round(amountUsd * CREDITS_PER_USD);

  await prisma.$transaction([
    prisma.userAICredits.upsert({
      where: { userId: user.id },
      create: { userId: user.id, credits: creditsToAdd },
      update: { credits: { increment: creditsToAdd } },
    }),
    prisma.invoice.create({
      data: {
        userId: user.id,
        amountCents: Math.round(amountUsd * 100),
        status: "paid",
        description: `Admin add: ${amountUsd} USD (${creditsToAdd} credits) via ${paymentMethod}`,
      },
    }),
  ]);

  await restartCreditsBotsForUser(user.id);

  return NextResponse.json({
    ok: true,
    message: `Added $${amountUsd} (${creditsToAdd} credits) to ${user.email}`,
  });
}
