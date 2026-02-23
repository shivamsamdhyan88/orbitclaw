import { prisma } from "@/lib/prisma";

export async function recordAdminEvent(params: {
  actorEmail: string;
  type: string;
  message?: string | null;
  userId?: number | null;
  botId?: number | null;
}) {
  await prisma.adminEvent.create({
    data: {
      actorEmail: params.actorEmail,
      type: params.type,
      message: params.message ?? null,
      userId: params.userId ?? null,
      botId: params.botId ?? null,
    },
  });
}

