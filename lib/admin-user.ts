import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";

const DEFAULT_ADMIN_EMAIL = process.env.DEFAULT_ADMIN_EMAIL || "admin@local";
const DEFAULT_ADMIN_PASSWORD = process.env.DEFAULT_ADMIN_PASSWORD || "admin";

export function getDefaultAdminEmail() {
  return DEFAULT_ADMIN_EMAIL;
}

export async function ensureDefaultAdminUser() {
  const existing = await prisma.adminUser.findFirst({
    select: { id: true, email: true, role: true },
  });
  if (existing) return existing;

  const passwordHash = await bcrypt.hash(DEFAULT_ADMIN_PASSWORD, 12);
  return await prisma.adminUser.create({
    data: {
      email: DEFAULT_ADMIN_EMAIL,
      passwordHash,
      role: "super_admin",
    },
    select: { id: true, email: true, role: true },
  });
}

export async function verifyAdminPassword(params: {
  email: string;
  password: string;
}): Promise<{ ok: true; adminId: string; email: string } | { ok: false }> {
  const email = params.email.trim().toLowerCase();
  const password = params.password;

  if (!email || !password) return { ok: false };

  await ensureDefaultAdminUser();

  const admin = await prisma.adminUser.findUnique({
    where: { email },
    select: { id: true, email: true, role: true, passwordHash: true },
  });
  if (!admin) return { ok: false };
  if (admin.role !== "super_admin") return { ok: false };

  const ok = await bcrypt.compare(password, admin.passwordHash);
  if (!ok) return { ok: false };

  await prisma.adminUser.update({
    where: { id: admin.id },
    data: { lastLoginAt: new Date() },
  });

  return { ok: true, adminId: admin.id, email: admin.email };
}

export async function changeAdminPassword(params: {
  email: string;
  currentPassword: string;
  newPassword: string;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const email = params.email.trim().toLowerCase();
  if (!email) return { ok: false, error: "Invalid email." };

  const admin = await prisma.adminUser.findUnique({
    where: { email },
    select: { id: true, passwordHash: true, role: true },
  });
  if (!admin) return { ok: false, error: "Admin user not found." };
  if (admin.role !== "super_admin")
    return { ok: false, error: "Unauthorized." };

  const currentOk = await bcrypt.compare(params.currentPassword, admin.passwordHash);
  if (!currentOk) return { ok: false, error: "Current password is incorrect." };

  const next = params.newPassword.trim();
  if (next.length < 6)
    return { ok: false, error: "New password must be at least 6 characters." };

  const passwordHash = await bcrypt.hash(next, 12);
  await prisma.adminUser.update({
    where: { id: admin.id },
    data: { passwordHash },
  });

  return { ok: true };
}

