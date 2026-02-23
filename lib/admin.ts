export function getAdminEmailsFromEnv(): string[] {
  const raw = process.env.ADMIN_EMAILS || "";
  return raw
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
}

export function getAdminDomainFromEnv(): string | null {
  const raw = (process.env.ADMIN_DOMAIN || "").trim().toLowerCase();
  return raw.length > 0 ? raw : null;
}

export function isAdminEmail(email?: string | null): boolean {
  if (!email) return false;
  const normalized = email.trim().toLowerCase();

  const allowlist = getAdminEmailsFromEnv();
  if (allowlist.includes(normalized)) return true;

  const domain = getAdminDomainFromEnv();
  if (domain && normalized.endsWith(`@${domain}`)) return true;

  return false;
}

