import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getStripe } from "@/lib/stripe";
import { executeDeployment } from "@/lib/deploy-execute";

/** When webhook is not set up, verify Stripe session on redirect and complete deployment. */
async function verifyStripeSessionAndComplete(sessionId: string) {
  const pending = await prisma.pendingDeployment.findFirst({
    where: { stripeSessionId: sessionId },
    select: { id: true, status: true },
  });
  if (!pending || pending.status !== "pending_payment") return;

  try {
    const stripe = await getStripe();
    const session = await stripe.checkout.sessions.retrieve(sessionId);
    if (session.payment_status !== "paid") return;

    await prisma.pendingDeployment.update({
      where: { id: pending.id },
      data: { status: "paid" },
    });
    await prisma.invoice.updateMany({
      where: { pendingDeploymentId: pending.id },
      data: { status: "paid" },
    });
    await executeDeployment(pending.id);
  } catch {
    // Stripe not configured or API error - webhook will handle when set up
  }
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const sessionId = searchParams.get("session_id");
  const pendingDeploymentId = searchParams.get("pending_deployment_id");

  // session_id: no auth required - Stripe redirects here after payment, session_id is proof
  if (sessionId) {
    await verifyStripeSessionAndComplete(sessionId);

    const pending = await prisma.pendingDeployment.findFirst({
      where: { stripeSessionId: sessionId },
      select: { status: true, deploymentId: true },
    });
    if (!pending) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json({
      status: pending.status,
      deploymentId: pending.deploymentId,
    });
  }

  // pending_deployment_id: requires auth (user checking their own deployment)
  const session = await getServerSession(authOptions);
  const userId = (session?.user as { id?: number } | undefined)?.id;
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (pendingDeploymentId) {
    const pending = await prisma.pendingDeployment.findFirst({
      where: { id: pendingDeploymentId, userId },
      select: { status: true, deploymentId: true },
    });
    if (!pending) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json({
      status: pending.status,
      deploymentId: pending.deploymentId,
    });
  }

  return NextResponse.json({ error: "session_id or pending_deployment_id required" }, { status: 400 });
}
