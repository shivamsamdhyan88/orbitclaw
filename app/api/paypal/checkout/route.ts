import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getAppUrl } from "@/lib/stripe";
import { getPayPalServerConfig, createPayPalSubscription } from "@/lib/paypal";

export const runtime = "nodejs";

type Body = {
  plan: "starter" | "pro";
};

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  const userId = (session?.user as { id?: number } | undefined)?.id;
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await req.json().catch(() => null)) as Body | null;
  if (!body?.plan || (body.plan !== "starter" && body.plan !== "pro")) {
    return NextResponse.json({ error: "Missing or invalid plan." }, { status: 400 });
  }

  const config = await getPayPalServerConfig();
  if (!config) {
    return NextResponse.json(
      { error: "PayPal is not configured. Enable PayPal and add credentials in admin settings." },
      { status: 500 }
    );
  }

  if ("apiUsername" in config && "apiPassword" in config && "apiSignature" in config) {
    return NextResponse.json(
      { error: "PayPal subscriptions require Client ID and Secret (REST API). Classic API (Username/Password/Signature) supports one-time payments only." },
      { status: 400 }
    );
  }

  const appUrl = getAppUrl();
  const returnUrl = `${appUrl}/app/billing/success?provider=paypal`;
  const cancelUrl = `${appUrl}/app/billing`;

  try {
    const { subscriptionId, approvalUrl } = await createPayPalSubscription(config, {
      plan: body.plan,
      userId,
      returnUrl,
      cancelUrl,
    });

    // Store pending subscription so webhook can match userId (custom_id is set)
    return NextResponse.json({ ok: true, url: approvalUrl, subscriptionId });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "PayPal checkout failed";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
