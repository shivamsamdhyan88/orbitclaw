import { NextResponse } from "next/server";
import Stripe from "stripe";
import { UserPlan } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getStripe } from "@/lib/stripe";
import { executeDeployment } from "@/lib/deploy-execute";
import { restartCreditsBotsForUser } from "@/lib/restart-credits-bots-for-user";

export const runtime = "nodejs";

function centsForPlan(plan: string | null | undefined) {
  if (plan === "starter") return Number(process.env.PLAN_STARTER_CENTS || 0) || 0;
  if (plan === "pro") return Number(process.env.PLAN_PRO_CENTS || 0) || 0;
  return 0;
}

export async function POST(req: Request) {
  const webhookSecret = (process.env.STRIPE_WEBHOOK_SECRET || "").trim();
  if (!webhookSecret) {
    return NextResponse.json(
      { error: "Missing STRIPE_WEBHOOK_SECRET." },
      { status: 500 }
    );
  }

  const stripe = await getStripe();
  const sig = req.headers.get("stripe-signature");
  if (!sig) return NextResponse.json({ error: "Missing signature." }, { status: 400 });

  const body = await req.text();
  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(body, sig, webhookSecret);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Invalid signature";
    return NextResponse.json({ error: message }, { status: 400 });
  }

  try {
    if (event.type === "checkout.session.completed") {
      const session = event.data.object as Stripe.Checkout.Session;
      const metadata = session.metadata || {};
      const rawUserId = session.client_reference_id ?? metadata.userId;
      const userId = rawUserId != null ? parseInt(String(rawUserId), 10) : NaN;
      const plan = metadata.plan;
      const customerId =
        typeof session.customer === "string" ? session.customer : session.customer?.id;
      const subscriptionId =
        typeof session.subscription === "string"
          ? session.subscription
          : session.subscription?.id;

      // One-time credit purchase
      if (metadata.type === "credits" && !isNaN(userId)) {
        const credits = parseInt(metadata.credits || "0", 10);
        if (credits > 0) {
          await prisma.$executeRaw`
            INSERT INTO "UserAICredits" (id, "userId", credits, "balanceCents", "updatedAt")
            VALUES (gen_random_uuid()::text, ${userId}, ${credits}, 0, NOW())
            ON CONFLICT ("userId") DO UPDATE SET credits = "UserAICredits".credits + ${credits}, "updatedAt" = NOW()
          `;
          const amountCents = parseInt(metadata.priceCents || "0", 10);
          await prisma.invoice.create({
            data: {
              userId,
              amountCents,
              status: "paid",
              description: `${credits.toLocaleString()} AI credits`,
            },
          });
          await restartCreditsBotsForUser(userId);
        }
      }
      // One-time deployment payment
      else if (metadata.type === "deployment" && metadata.pendingDeploymentId) {
        const pendingId = metadata.pendingDeploymentId as string;
        await prisma.pendingDeployment.update({
          where: { id: pendingId },
          data: { status: "paid" },
        });
        await prisma.invoice.updateMany({
          where: { pendingDeploymentId: pendingId },
          data: { status: "paid" },
        });
        await executeDeployment(pendingId);
      }
      // Subscription payment (existing flow) - also grant plan credits
      else if (!isNaN(userId) && subscriptionId) {
        const nextPlan: UserPlan =
          plan === "free" || plan === "starter" || plan === "pro"
            ? plan
            : "starter";
        await prisma.user.update({
          where: { id: userId },
          data: { plan: nextPlan, status: "active" },
        });
        // Grant AI credits from plan (1 USD = 1000 credits)
        const planRow = await prisma.$queryRaw<{ aiCredits: number }[]>`
          SELECT "aiCredits" FROM "Plan" WHERE slug = ${plan} LIMIT 1
        `.then((r) => r[0]?.aiCredits ?? 0);
        const creditsToAdd = planRow;
        if (creditsToAdd > 0) {
          await prisma.$executeRaw`
            INSERT INTO "UserAICredits" (id, "userId", credits, "balanceCents", "updatedAt")
            VALUES (gen_random_uuid()::text, ${userId}, ${creditsToAdd}, 0, NOW())
            ON CONFLICT ("userId") DO UPDATE SET credits = "UserAICredits".credits + ${creditsToAdd}, "updatedAt" = NOW()
          `;
          await restartCreditsBotsForUser(userId);
        }
        await prisma.billing.upsert({
          where: { userId },
          create: {
            userId,
            stripeCustomerId: customerId || null,
            stripeSubscriptionId: subscriptionId || null,
            status: "paid",
            monthlyAmountCents: centsForPlan(plan),
            lastPaymentAt: new Date(),
          },
          update: {
            stripeCustomerId: customerId || undefined,
            stripeSubscriptionId: subscriptionId || undefined,
            status: "paid",
            monthlyAmountCents: centsForPlan(plan),
            lastPaymentAt: new Date(),
          },
        });
      }
    }

    if (event.type === "invoice.payment_succeeded") {
      // Stripe typings differ across API versions; read loosely.
      const invoice = event.data.object as Stripe.Invoice & {
        subscription?: string | { id: string } | null;
      };
      const subscriptionId =
        typeof invoice.subscription === "string"
          ? invoice.subscription
          : invoice.subscription?.id;
      if (subscriptionId) {
        await prisma.billing.updateMany({
          where: { stripeSubscriptionId: subscriptionId },
          data: { status: "paid", lastPaymentAt: new Date() },
        });
      }
    }

    if (event.type === "invoice.payment_failed") {
      const invoice = event.data.object as Stripe.Invoice & {
        subscription?: string | { id: string } | null;
      };
      const subscriptionId =
        typeof invoice.subscription === "string"
          ? invoice.subscription
          : invoice.subscription?.id;
      if (subscriptionId) {
        const bills = await prisma.billing.findMany({
          where: { stripeSubscriptionId: subscriptionId },
          select: { userId: true },
        });
        await prisma.billing.updateMany({
          where: { stripeSubscriptionId: subscriptionId },
          data: { status: "failed" },
        });
        for (const b of bills) {
          await prisma.user.update({
            where: { id: b.userId },
            data: { status: "unpaid" },
          });
        }
      }
    }

    if (event.type === "customer.subscription.deleted") {
      const sub = event.data.object as Stripe.Subscription;
      const subscriptionId = sub.id;
      const bills = await prisma.billing.findMany({
        where: { stripeSubscriptionId: subscriptionId },
        select: { userId: true },
      });
      await prisma.billing.updateMany({
        where: { stripeSubscriptionId: subscriptionId },
        data: { status: "unpaid" },
      });
      for (const b of bills) {
        await prisma.user.update({
          where: { id: b.userId },
          data: { status: "unpaid" },
        });
      }
    }
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Webhook handler failed";
    return NextResponse.json({ error: msg }, { status: 500 });
  }

  return NextResponse.json({ received: true });
}

