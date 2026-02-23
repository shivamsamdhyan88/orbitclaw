import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  getPayPalServerConfig,
  doExpressCheckoutPayment,
  capturePayPalOrder,
} from "@/lib/paypal";
import { executeDeployment } from "@/lib/deploy-execute";

export const runtime = "nodejs";

type Body = {
  pendingDeploymentId: string;
  token: string;
  payerId?: string | null;
};

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  const userId = (session?.user as { id?: number } | undefined)?.id;
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await req.json().catch(() => null)) as Body | null;
  if (!body?.pendingDeploymentId || !body?.token) {
    return NextResponse.json(
      { error: "Missing pendingDeploymentId or token." },
      { status: 400 }
    );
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
      { error: "PayPal is not configured." },
      { status: 500 }
    );
  }

  try {
    if ("apiUsername" in config && "apiPassword" in config && "apiSignature" in config) {
      if (!body.payerId) {
        return NextResponse.json(
          { error: "PayPal PayerID is required for Classic API." },
          { status: 400 }
        );
      }
      await doExpressCheckoutPayment(config, {
        token: body.token,
        payerId: body.payerId,
        amountCents: pending.amountCents,
      });
    } else {
      await capturePayPalOrder(config, body.token);
    }

    await prisma.pendingDeployment.update({
      where: { id: pending.id },
      data: { status: "paid" },
    });
    await prisma.invoice.updateMany({
      where: { pendingDeploymentId: pending.id },
      data: { status: "paid" },
    });

    const result = await executeDeployment(pending.id);

    if (!result.success) {
      return NextResponse.json(
        { error: result.error || "Deployment failed", deploymentId: result.deploymentId },
        { status: 500 }
      );
    }

    return NextResponse.json({
      ok: true,
      deploymentId: result.deploymentId,
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Payment capture failed";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
