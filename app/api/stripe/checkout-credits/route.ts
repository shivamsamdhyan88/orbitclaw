import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getAppUrl, getStripe } from "@/lib/stripe";

export const runtime = "nodejs";

type Body = {
  packId: string;
  priceCents: number;
  credits: number;
  promoCode?: string;
};

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  const email = session?.user?.email;
  const userId = (session?.user as { id?: number } | undefined)?.id;
  if (!email || !userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await req.json().catch(() => null)) as Body | null;
  if (!body?.packId || typeof body.priceCents !== "number" || typeof body.credits !== "number") {
    return NextResponse.json({ error: "Missing packId, priceCents, or credits." }, { status: 400 });
  }

  if (body.priceCents < 50) {
    return NextResponse.json({ error: "Minimum amount is $0.50." }, { status: 400 });
  }

  const stripe = await getStripe();
  const appUrl = getAppUrl();

  const billing = await prisma.billing.findUnique({
    where: { userId },
    select: { stripeCustomerId: true },
  });

  let customerId = billing?.stripeCustomerId || null;
  if (!customerId) {
    const customer = await stripe.customers.create({
      email,
      metadata: { userId: String(userId) },
    });
    customerId = customer.id;
    await prisma.billing.upsert({
      where: { userId },
      create: {
        userId,
        stripeCustomerId: customerId,
        status: "unpaid",
        monthlyAmountCents: 0,
      },
      update: { stripeCustomerId: customerId },
    });
  }

  const checkout = await stripe.checkout.sessions.create({
    mode: "payment",
    customer: customerId,
    line_items: [
      {
        price_data: {
          currency: "usd",
          product_data: {
            name: `${body.credits.toLocaleString()} AI Credits`,
            description: `1 USD = 1,000 credits`,
          },
          unit_amount: body.priceCents,
        },
        quantity: 1,
      },
    ],
    success_url: `${appUrl}/app/billing/success?session_id={CHECKOUT_SESSION_ID}&type=credits`,
    cancel_url: `${appUrl}/app/billing`,
    client_reference_id: String(userId),
    metadata: {
      userId: String(userId),
      type: "credits",
      packId: body.packId,
      credits: String(body.credits),
      priceCents: String(body.priceCents),
    },
  });

  return NextResponse.json({ ok: true, url: checkout.url });
}
