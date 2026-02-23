import { NextResponse } from "next/server";
import { getAdminEmailFromRequest } from "@/lib/admin-guard";
import { prisma } from "@/lib/prisma";
import { restartGatewaysForProvider } from "@/lib/restart-gateway-for-provider";

export async function GET() {
  const email = await getAdminEmailFromRequest();
  if (!email) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const providers = await prisma.aIProvider.findMany({
    orderBy: { provider: "asc" },
    select: {
      id: true,
      provider: true,
      modelDefault: true,
      balanceUsd: true,
      balanceAt: true,
      active: true,
    },
  });

  return NextResponse.json({
    providers: providers.map((p) => ({
      ...p,
      balanceAt: p.balanceAt?.toISOString() ?? null,
    })),
  });
}

export async function POST(req: Request) {
  const email = await getAdminEmailFromRequest();
  if (!email) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await req.json().catch(() => null)) as {
    provider?: string;
    apiKeyEnc?: string;
    modelDefault?: string;
  } | null;

  if (!body?.provider || !/^(openai|anthropic|google)$/.test(body.provider)) {
    return NextResponse.json({ error: "Invalid provider" }, { status: 400 });
  }

  await prisma.aIProvider.upsert({
    where: { provider: body.provider },
    create: {
      provider: body.provider,
      apiKeyEnc: body.apiKeyEnc || null,
      modelDefault: body.modelDefault || null,
    },
    update: {
      apiKeyEnc: body.apiKeyEnc ?? undefined,
      modelDefault: body.modelDefault ?? undefined,
    },
  });

  if (body.apiKeyEnc) {
    await restartGatewaysForProvider(
      body.provider as "openai" | "anthropic" | "google"
    );
  }

  return NextResponse.json({ ok: true });
}
