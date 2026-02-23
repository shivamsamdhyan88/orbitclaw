import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getServerSession(authOptions);
  const rawId = (session?.user as { id?: number | string } | undefined)?.id;
  const id =
    typeof rawId === "number"
      ? rawId
      : typeof rawId === "string"
        ? parseInt(rawId, 10)
        : NaN;
  if (!id || isNaN(id)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const user = await prisma.user.findUnique({
      where: { id },
      select: { totpEnabled: true },
    });
    return NextResponse.json({ enabled: !!user?.totpEnabled });
  } catch {
    return NextResponse.json({ enabled: false });
  }
}
