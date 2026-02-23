import { NextResponse } from "next/server";
import { getAdminEmailFromRequest } from "@/lib/admin-guard";
import { prisma } from "@/lib/prisma";
import { fetchProviderBalance } from "@/lib/fetch-provider-balance";

export async function POST(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const email = await getAdminEmailFromRequest();
  if (!email) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const provider = await prisma.aIProvider.findUnique({
    where: { id },
    select: { provider: true, apiKeyEnc: true },
  });

  if (!provider) {
    return NextResponse.json({ error: "Provider not found" }, { status: 404 });
  }

  const { balanceUsd, error } = await fetchProviderBalance(
    provider.provider,
    provider.apiKeyEnc
  );

  await prisma.aIProvider.update({
    where: { id },
    data: {
      balanceUsd,
      balanceAt: new Date(),
    },
  });

  return NextResponse.json({
    ok: true,
    balanceUsd: balanceUsd ?? null,
    error: error ?? null,
  });
}
