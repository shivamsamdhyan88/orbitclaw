import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getAppUrl, getStripe } from "@/lib/stripe";

export const runtime = "nodejs";

type Body = {
  plan: "starter" | "pro";
};

function priceIdForPlan(plan: Body["plan"]) {
  if (plan === "starter") return process.env.STRIPE_PRICE_STARTER || "";
  if (plan === "pro") return process.env.STRIPE_PRICE_PRO || "";
  return "";
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  const email = session?.user?.email;
  const userId = (session?.user as { id?: number } | undefined)?.id;
  if (!email || !userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await req.json().catch(() => null)) as Body | null;
  if (!body?.plan) {
    return NextResponse.json({ error: "Missing plan." }, { status: 400 });
  }

  const priceId = priceIdForPlan(body.plan).trim();
  if (!priceId) {
    return NextResponse.json(
      {
        error:
          "Missing Stripe price id in env. Set STRIPE_PRICE_STARTER / STRIPE_PRICE_PRO.",
      },
      { status: 500 }
    );
  }

  const stripe = await getStripe();
  const appUrl = getAppUrl();

  const billing = await prisma.billing.findUnique({
    where: { userId },
    select: { stripeCustomerId: true },
  });

  let customerId = billing?.stripeCustomerId || "";
  if (!customerId) {
    const customer = await stripe.customers.create({
      email,
      metadata: { userId },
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
    mode: "subscription",
    customer: customerId,
    line_items: [{ price: priceId, quantity: 1 }],
    success_url: `${appUrl}/app/billing/success?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${appUrl}/app/billing`,
    client_reference_id: String(userId),
    metadata: { userId: String(userId), plan: body.plan },
    subscription_data: {
      metadata: { userId: String(userId), plan: body.plan },
    },
  });

  return NextResponse.json({ ok: true, url: checkout.url });
}

