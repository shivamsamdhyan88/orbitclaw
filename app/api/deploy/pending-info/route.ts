import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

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
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  return NextResponse.json({
    pendingDeploymentId: pending.id,
    amountCents: pending.amountCents,
    planName: pending.plan.name,
  });
}
