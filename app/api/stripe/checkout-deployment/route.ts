import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getAppUrl, getStripe } from "@/lib/stripe";

export const runtime = "nodejs";

type Body = {
  pendingDeploymentId: string;
  returnBaseUrl?: string;
};

export async function POST(req: Request) {
  try {
  const session = await getServerSession(authOptions);
  const email = session?.user?.email;
  const userId = (session?.user as { id?: number } | undefined)?.id;
  if (!email || !userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await req.json().catch(() => null)) as Body | null;
  if (!body?.pendingDeploymentId) {
    return NextResponse.json({ error: "Missing pendingDeploymentId." }, { status: 400 });
  }

  const pending = await prisma.pendingDeployment.findFirst({
    where: { id: body.pendingDeploymentId, userId, status: "pending_payment" },
    include: { plan: true },
  });
  if (!pending) {
    return NextResponse.json(
      { error: "Pending deployment not found or already paid." },
      { status: 404 }
    );
  }

  let stripe;
  try {
    stripe = await getStripe();
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Stripe is not configured.";
    return NextResponse.json({ error: msg }, { status: 503 });
  }
  const fallbackUrl = getAppUrl();
  const appUrl =
    body.returnBaseUrl && /^https?:\/\/[^/]+$/.test(body.returnBaseUrl.trim())
      ? body.returnBaseUrl.trim().replace(/\/$/, "")
      : fallbackUrl;

  const billing = await prisma.billing.findFirst({
    where: { userId },
    select: { stripeCustomerId: true },
  });

  let customerId = billing?.stripeCustomerId || "";
  try {
    if (!customerId) {
      const customer = await stripe.customers.create({
        email,
        metadata: { userId: String(userId) },
      });
      customerId = customer.id;
      const existingBilling = await prisma.billing.findFirst({ where: { userId } });
      if (existingBilling) {
        await prisma.billing.update({
          where: { id: existingBilling.id },
          data: { stripeCustomerId: customerId },
        });
      } else {
        await prisma.billing.create({
          data: {
            userId,
            stripeCustomerId: customerId,
            status: "unpaid",
            monthlyAmountCents: 0,
          },
        });
      }
    }

    const checkout = await stripe.checkout.sessions.create({
    mode: "payment",
    customer: customerId,
    line_items: [
      {
        price_data: {
          currency: "usd",
          unit_amount: pending.amountCents,
          product_data: {
            name: `${pending.plan.name} - Deployment`,
            description: `One-time payment for OpenClaw agent deployment`,
          },
        },
        quantity: 1,
      },
    ],
    success_url: `${appUrl}/deploy/success?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${appUrl}/app/billing`,
    client_reference_id: String(userId),
    metadata: {
      userId: String(userId),
      pendingDeploymentId: pending.id,
      type: "deployment",
    },
  });

    await prisma.pendingDeployment.update({
      where: { id: pending.id },
      data: { stripeSessionId: checkout.id },
    });

    const url = checkout.url;
    if (!url) {
      return NextResponse.json(
        { error: "Stripe did not return a checkout URL." },
        { status: 502 }
      );
    }
    return NextResponse.json({ ok: true, url });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Stripe API error.";
    return NextResponse.json({ error: msg }, { status: 502 });
  }
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Stripe checkout failed.";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
