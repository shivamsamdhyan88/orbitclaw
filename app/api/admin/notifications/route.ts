import { NextResponse } from "next/server";
import { getAdminEmailFromRequest } from "@/lib/admin-guard";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const email = await getAdminEmailFromRequest();
  if (!email) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const notifications = await prisma.notification.findMany({
    orderBy: { createdAt: "desc" },
    take: 50,
  });
  return NextResponse.json({ notifications });
}

export async function POST(req: Request) {
  const email = await getAdminEmailFromRequest();
  if (!email) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = (await req.json().catch(() => null)) as { title?: string; body?: string } | null;
  if (!body?.title) {
    return NextResponse.json({ error: "title required" }, { status: 400 });
  }

  const notification = await prisma.notification.create({
    data: {
      title: body.title,
      body: body.body ?? null,
    },
  });
  return NextResponse.json({ notification });
}
