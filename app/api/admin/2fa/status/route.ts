import { NextResponse } from "next/server";
import { getAdminEmailFromRequest } from "@/lib/admin-guard";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

export async function GET() {
  const email = await getAdminEmailFromRequest();
  if (!email) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const admin = await prisma.adminUser.findUnique({
    where: { email },
    select: { totpEnabled: true, totpEnabledAt: true },
  });
  return NextResponse.json({
    enabled: !!admin?.totpEnabled,
    enabledAt: admin?.totpEnabledAt?.toISOString() ?? null,
  });
}

