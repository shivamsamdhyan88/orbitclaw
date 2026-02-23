import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAdminEmailFromRequest } from "@/lib/admin-guard";
import { recordAdminEvent } from "@/lib/admin-events";

export const runtime = "nodejs";

type Body = {
  userId?: number | string;
  status?: "active" | "unpaid" | "blocked";
};

export async function POST(req: Request) {
  const actorEmail = await getAdminEmailFromRequest();
  if (!actorEmail) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await req.json().catch(() => null)) as Body | null;
  const rawId = body?.userId;
  const userId = typeof rawId === "number" ? rawId : parseInt(String(rawId ?? ""), 10);
  if (!rawId || isNaN(userId) || !body?.status) {
    return NextResponse.json({ error: "Missing userId/status." }, { status: 400 });
  }

  const user = await prisma.user.update({
    where: { id: userId },
    data: { status: body.status },
    select: { id: true, email: true, status: true },
  });

  await recordAdminEvent({
    actorEmail,
    type: "user.status_changed",
    userId: user.id,
    message: `${user.email ?? user.id} → ${user.status}`,
  });

  return NextResponse.json({ ok: true, user });
}

