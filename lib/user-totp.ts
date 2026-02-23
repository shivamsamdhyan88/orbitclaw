import { authenticator } from "otplib";
import { prisma } from "@/lib/prisma";
import { seal, unseal } from "@/lib/crypto-seal";

authenticator.options = { window: 1 };

const ISSUER = process.env.NEXTAUTH_URL
  ? new URL(process.env.NEXTAUTH_URL).hostname
  : "OpenClaw";

function toUserId(userId: number | string): number {
  return typeof userId === "number" ? userId : parseInt(String(userId), 10);
}

export async function startUserTotpSetup(userId: number | string) {
  const uid = toUserId(userId);
  const user = await prisma.user.findUnique({
    where: { id: uid },
    select: { email: true },
  });
  if (!user?.email) throw new Error("User not found");

  const secret = authenticator.generateSecret();
  const otpauthUrl = authenticator.keyuri(user.email, ISSUER, secret);

  await prisma.user.update({
    where: { id: uid },
    data: {
      totpSecretEnc: seal(secret),
      totpEnabled: false,
      totpEnabledAt: null,
    },
  });

  return { secret, otpauthUrl };
}

export async function getUserTotpSecret(userId: number | string): Promise<string | null> {
  const uid = toUserId(userId);
  const u = await prisma.user.findUnique({
    where: { id: uid },
    select: { totpSecretEnc: true },
  });
  if (!u?.totpSecretEnc) return null;
  return unseal(u.totpSecretEnc);
}

export async function verifyUserTotpCode(userId: number | string, code: string): Promise<boolean> {
  const secret = await getUserTotpSecret(userId);
  if (!secret) return false;
  return authenticator.check(code.replace(/\s+/g, ""), secret);
}

export async function enableUserTotp(userId: number | string, code: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const ok = await verifyUserTotpCode(userId, code);
  if (!ok) return { ok: false, error: "Invalid code." };
  const uid = toUserId(userId);
  await prisma.user.update({
    where: { id: uid },
    data: { totpEnabled: true, totpEnabledAt: new Date() },
  });
  return { ok: true };
}

export async function disableUserTotp(userId: number | string) {
  const uid = toUserId(userId);
  await prisma.user.update({
    where: { id: uid },
    data: {
      totpEnabled: false,
      totpSecretEnc: null,
      totpEnabledAt: null,
    },
  });
}
