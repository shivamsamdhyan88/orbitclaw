import { NextResponse } from "next/server";
import { UserPlan } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getPayPalServerConfig, getPayPalAccessToken } from "@/lib/paypal";

export const runtime = "nodejs";

function centsForPlan(plan: string | null | undefined) {
  if (plan === "starter") return Number(process.env.PLAN_STARTER_CENTS || 0) || 0;
  if (plan === "pro") return Number(process.env.PLAN_PRO_CENTS || 0) || 0;
  return 0;
}

type PayPalWebhookEvent = {
  id?: string;
  event_type?: string;
  resource?: {
    id?: string;
    custom_id?: string;
    status?: string;
    plan_id?: string;
  };
};

async function verifyWebhook(body: string, headers: Headers): Promise<boolean> {
  const webhookId = (process.env.PAYPAL_WEBHOOK_ID || "").trim();
  if (!webhookId) return true; // Skip verification if not configured (dev)

  const config = await getPayPalServerConfig();
  if (!config) return false;
  if ("apiUsername" in config) return false; // Webhook verification requires REST API

  const authAlgo = headers.get("paypal-auth-algo");
  const certUrl = headers.get("paypal-cert-url");
  const transmissionId = headers.get("paypal-transmission-id");
  const transmissionSig = headers.get("paypal-transmission-sig");
  const transmissionTime = headers.get("paypal-transmission-time");

  if (!authAlgo || !certUrl || !transmissionId || !transmissionSig || !transmissionTime) {
    return false;
  }

  const token = await getPayPalAccessToken(config);
  const base =
    (process.env.PAYPAL_MODE || "sandbox") === "live"
      ? "https://api-m.paypal.com"
      : "https://api-m.sandbox.paypal.com";

  const verifyRes = await fetch(`${base}/v1/notifications/verify-webhook-signature`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      auth_algo: authAlgo,
      cert_url: certUrl,
      transmission_id: transmissionId,
      transmission_sig: transmissionSig,
      transmission_time: transmissionTime,
      webhook_id: webhookId,
      webhook_event: JSON.parse(body) as object,
    }),
  });

  if (!verifyRes.ok) return false;
  const result = (await verifyRes.json()) as { verification_status?: string };
  return result.verification_status === "SUCCESS";
}

export async function POST(req: Request) {
  const body = await req.text();
  const event = JSON.parse(body) as PayPalWebhookEvent;

  const verified = await verifyWebhook(body, req.headers);
  if (!verified) {
    return NextResponse.json({ error: "Invalid webhook signature" }, { status: 400 });
  }

  const eventType = event.event_type;
  const resource = event.resource;
  const subscriptionId = resource?.id;
  const customId = resource?.custom_id;
  const [rawUserId, planSlug] = customId ? customId.split(":") : [undefined, undefined];
  const userId = rawUserId ? parseInt(rawUserId, 10) : NaN;
  const plan: UserPlan =
    planSlug === "starter" || planSlug === "pro" ? planSlug : "starter";

  try {
    if (eventType === "BILLING.SUBSCRIPTION.ACTIVATED") {
      if (isNaN(userId) || !subscriptionId) {
        return NextResponse.json({ received: true });
      }
      await prisma.user.update({
        where: { id: userId },
        data: { plan, status: "active" },
      });
      await prisma.billing.upsert({
        where: { userId },
        create: {
          userId,
          paypalSubscriptionId: subscriptionId,
          status: "paid",
          monthlyAmountCents: centsForPlan(plan),
          lastPaymentAt: new Date(),
        },
        update: {
          paypalSubscriptionId: subscriptionId,
          status: "paid",
          monthlyAmountCents: centsForPlan(plan),
          lastPaymentAt: new Date(),
        },
      });
    }

    if (eventType === "PAYMENT.SALE.COMPLETED") {
      if (!subscriptionId) return NextResponse.json({ received: true });
      await prisma.billing.updateMany({
        where: { paypalSubscriptionId: subscriptionId },
        data: { status: "paid", lastPaymentAt: new Date() },
      });
    }

    if (eventType === "BILLING.SUBSCRIPTION.PAYMENT.FAILED") {
      if (!subscriptionId) return NextResponse.json({ received: true });
      const bills = await prisma.billing.findMany({
        where: { paypalSubscriptionId: subscriptionId },
        select: { userId: true },
      });
      await prisma.billing.updateMany({
        where: { paypalSubscriptionId: subscriptionId },
        data: { status: "failed" },
      });
      for (const b of bills) {
        await prisma.user.update({
          where: { id: b.userId },
          data: { status: "unpaid" },
        });
      }
    }

    if (
      eventType === "BILLING.SUBSCRIPTION.CANCELLED" ||
      eventType === "BILLING.SUBSCRIPTION.EXPIRED" ||
      eventType === "BILLING.SUBSCRIPTION.SUSPENDED"
    ) {
      if (!subscriptionId) return NextResponse.json({ received: true });
      const bills = await prisma.billing.findMany({
        where: { paypalSubscriptionId: subscriptionId },
        select: { userId: true },
      });
      await prisma.billing.updateMany({
        where: { paypalSubscriptionId: subscriptionId },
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
