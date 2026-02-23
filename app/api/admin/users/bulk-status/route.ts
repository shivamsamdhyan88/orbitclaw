import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAdminEmailFromRequest } from "@/lib/admin-guard";
import { recordAdminEvent } from "@/lib/admin-events";

export const runtime = "nodejs";

type Body = {
  userIds?: (number | string)[];
  status?: "active" | "unpaid" | "blocked";
};

export async function POST(req: Request) {
  const actorEmail = await getAdminEmailFromRequest();
  if (!actorEmail) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await req.json().catch(() => null)) as Body | null;
  const rawIds = body?.userIds;
  const status = body?.status;

  if (!Array.isArray(rawIds) || rawIds.length === 0 || !status) {
    return NextResponse.json({ error: "Missing userIds or status." }, { status: 400 });
  }

  const validStatus = ["active", "unpaid", "blocked"].includes(status) ? status : null;
  if (!validStatus) {
    return NextResponse.json({ error: "Invalid status." }, { status: 400 });
  }

  const userIds = rawIds
    .map((id) => (typeof id === "number" ? id : parseInt(String(id), 10)))
    .filter((id) => !isNaN(id));

  if (userIds.length === 0) {
    return NextResponse.json({ error: "No valid user IDs." }, { status: 400 });
  }

  const result = await prisma.user.updateMany({
    where: { id: { in: userIds } },
    data: { status: validStatus },
  });

  await recordAdminEvent({
    actorEmail,
    type: "user.bulk_status_changed",
    message: `${result.count} users → ${validStatus}`,
  });

  return NextResponse.json({ ok: true, count: result.count });
}
