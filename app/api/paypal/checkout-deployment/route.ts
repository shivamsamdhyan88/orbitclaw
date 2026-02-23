import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getAppUrl } from "@/lib/stripe";
import {
  getPayPalServerConfig,
  setExpressCheckout,
  createPayPalOrder,
} from "@/lib/paypal";

export const runtime = "nodejs";

type Body = {
  pendingDeploymentId: string;
};

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  const userId = (session?.user as { id?: number } | undefined)?.id;
  if (!userId) {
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

  const config = await getPayPalServerConfig();
  if (!config) {
    return NextResponse.json(
      { error: "PayPal is not configured. Enable PayPal in admin settings." },
      { status: 500 }
    );
  }

  const appUrl = getAppUrl();
  const returnUrl = `${appUrl}/app/deploy/paypal-return?pending=${encodeURIComponent(pending.id)}`;
  const cancelUrl = `${appUrl}/deploy/payment?pending=${encodeURIComponent(pending.id)}`;

  try {
    if ("apiUsername" in config && "apiPassword" in config && "apiSignature" in config) {
      const { redirectUrl } = await setExpressCheckout(config, {
        amountCents: pending.amountCents,
        customId: pending.id,
        description: `OpenClaw deployment: ${pending.plan.name}`,
        returnUrl,
        cancelUrl,
      });
      return NextResponse.json({ ok: true, url: redirectUrl });
    } else {
      const { approvalUrl } = await createPayPalOrder(config, {
        amountCents: pending.amountCents,
        customId: pending.id,
        description: `OpenClaw deployment: ${pending.plan.name}`,
        returnUrl,
        cancelUrl,
      });
      return NextResponse.json({ ok: true, url: approvalUrl });
    }
  } catch (e) {
    const msg = e instanceof Error ? e.message : "PayPal checkout failed";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
