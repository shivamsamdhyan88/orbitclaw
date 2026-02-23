import { prisma } from "@/lib/prisma";

export async function checkAdminLoginRateLimit(ip: string): Promise<{
  allowed: boolean;
  retryAfterMinutes?: number;
}> {
  const settings = await prisma.siteSettings.findFirst({
    orderBy: { updatedAt: "desc" },
    select: {
      loginRateLimitEnabled: true,
      loginMaxAttempts: true,
      loginWindowMinutes: true,
    },
  });

  if (!settings?.loginRateLimitEnabled) {
    return { allowed: true };
  }

  const maxAttempts = Math.min(20, Math.max(3, settings.loginMaxAttempts ?? 5));
  const windowMinutes = Math.min(60, Math.max(5, settings.loginWindowMinutes ?? 15));
  const windowStart = new Date(Date.now() - windowMinutes * 60 * 1000);

  const failedCount = await prisma.adminLoginAttempt.count({
    where: {
      ip,
      success: false,
      attemptedAt: { gte: windowStart },
    },
  });

  if (failedCount >= maxAttempts) {
    const oldest = await prisma.adminLoginAttempt.findFirst({
      where: { ip, success: false, attemptedAt: { gte: windowStart } },
      orderBy: { attemptedAt: "asc" },
      select: { attemptedAt: true },
    });
    const retryAfter = oldest
      ? Math.ceil((oldest.attemptedAt.getTime() + windowMinutes * 60 * 1000 - Date.now()) / 60000)
      : windowMinutes;
    return { allowed: false, retryAfterMinutes: Math.max(1, retryAfter) };
  }

  return { allowed: true };
}

export async function recordAdminLoginAttempt(params: {
  ip: string;
  email?: string;
  success: boolean;
}): Promise<void> {
  await prisma.adminLoginAttempt.create({
    data: {
      ip: params.ip,
      email: params.email ?? null,
      success: params.success,
    },
  });
}
