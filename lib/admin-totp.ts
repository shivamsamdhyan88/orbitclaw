import { authenticator } from "otplib";
import { prisma } from "@/lib/prisma";
import { seal, unseal } from "@/lib/crypto-seal";

authenticator.options = {
  window: 1, // allow +/- 1 step for minor clock drift
};

export function makeTotpLabel(params: { appName: string; email: string }) {
  return `${params.appName}:${params.email}`;
}

export async function startTotpSetup(params: { adminEmail: string }) {
  const secret = authenticator.generateSecret(); // base32
  const issuer = process.env.ADMIN_TOTP_ISSUER || "OpenClaw Admin";
  const label = makeTotpLabel({ appName: issuer, email: params.adminEmail });
  const otpauthUrl = authenticator.keyuri(params.adminEmail, issuer, secret);

  await prisma.adminUser.update({
    where: { email: params.adminEmail },
    data: {
      totpSecretEnc: seal(secret),
      totpEnabled: false,
      totpEnabledAt: null,
    },
  });

  return { secret, otpauthUrl, issuer, label };
}

export async function getAdminTotpSecret(adminEmail: string): Promise<string | null> {
  const admin = await prisma.adminUser.findUnique({
    where: { email: adminEmail },
    select: { totpSecretEnc: true },
  });
  if (!admin?.totpSecretEnc) return null;
  return unseal(admin.totpSecretEnc);
}

export async function isTotpEnabled(adminEmail: string): Promise<boolean> {
  const admin = await prisma.adminUser.findUnique({
    where: { email: adminEmail },
    select: { totpEnabled: true },
  });
  return !!admin?.totpEnabled;
}

export async function verifyTotpCode(params: { adminEmail: string; code: string }) {
  const secret = await getAdminTotpSecret(params.adminEmail);
  if (!secret) return false;
  return authenticator.check(params.code.replace(/\s+/g, ""), secret);
}

export async function enableTotp(params: { adminEmail: string; code: string }) {
  const ok = await verifyTotpCode(params);
  if (!ok) return { ok: false as const, error: "Invalid code." };

  await prisma.adminUser.update({
    where: { email: params.adminEmail },
    data: { totpEnabled: true, totpEnabledAt: new Date() },
  });
  return { ok: true as const };
}

export async function disableTotp(params: { adminEmail: string }) {
  await prisma.adminUser.update({
    where: { email: params.adminEmail },
    data: {
      totpEnabled: false,
      totpSecretEnc: null,
      totpEnabledAt: null,
      totpLastUsedAt: null,
    },
  });
}

