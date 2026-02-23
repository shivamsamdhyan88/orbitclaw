import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-guard";
import { prisma } from "@/lib/prisma";

export async function POST(req: Request) {
  await requireAdmin();
  const body = (await req.json().catch(() => null)) as
    | { userId?: number | string; name?: string; email?: string; plan?: string; status?: string }
    | null;

  const rawId = body?.userId;
  const userId = typeof rawId === "number" ? rawId : parseInt(String(rawId ?? ""), 10);
  if (!rawId || isNaN(userId)) {
    return NextResponse.json({ error: "userId required" }, { status: 400 });
  }

  const data: { name?: string | null; email?: string | null; plan?: "free" | "starter" | "pro"; status?: "active" | "unpaid" | "blocked" } = {};
  if (body?.name !== undefined) data.name = body.name.trim() || null;
  if (body?.email !== undefined) data.email = body.email.trim().toLowerCase() || null;
  if (body?.plan === "free" || body?.plan === "starter" || body?.plan === "pro") data.plan = body.plan;
  if (body?.status === "active" || body?.status === "unpaid" || body?.status === "blocked") data.status = body.status;

  await prisma.user.update({
    where: { id: userId },
    data,
  });

  return NextResponse.json({ ok: true });
}
