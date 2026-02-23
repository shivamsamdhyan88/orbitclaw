import crypto from "node:crypto";

const COOKIE_NAME = "admin_session";

type AdminSessionPayload = {
  v: 1;
  email: string;
  role: "super_admin";
  iat: number;
};

function base64url(input: Buffer | string) {
  const buf = Buffer.isBuffer(input) ? input : Buffer.from(input, "utf8");
  return buf
    .toString("base64")
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
}

function base64urlDecodeToString(input: string) {
  const b64 = input.replace(/-/g, "+").replace(/_/g, "/");
  const pad = b64.length % 4 === 0 ? "" : "=".repeat(4 - (b64.length % 4));
  return Buffer.from(b64 + pad, "base64").toString("utf8");
}

function timingSafeEqual(a: string, b: string) {
  const ab = Buffer.from(a, "utf8");
  const bb = Buffer.from(b, "utf8");
  if (ab.length !== bb.length) return false;
  return crypto.timingSafeEqual(ab, bb);
}

function getSigningSecret(): string {
  const secret = process.env.ADMIN_SESSION_SECRET || process.env.NEXTAUTH_SECRET;
  if (!secret) {
    // In practice this should always be set; fallback keeps dev from crashing.
    return "dev-only-secret-change-me";
  }
  return secret;
}

function sign(data: string): string {
  return base64url(
    crypto.createHmac("sha256", getSigningSecret()).update(data).digest()
  );
}

export function createAdminSessionToken(email: string): string {
  const payload: AdminSessionPayload = {
    v: 1,
    email,
    role: "super_admin",
    iat: Math.floor(Date.now() / 1000),
  };
  const body = base64url(JSON.stringify(payload));
  const sig = sign(body);
  return `${body}.${sig}`;
}

export function verifyAdminSessionToken(
  token: string
): AdminSessionPayload | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [body, sig] = parts;
  const expected = sign(body);
  if (!timingSafeEqual(sig, expected)) return null;

  try {
    const json = base64urlDecodeToString(body);
    const payload = JSON.parse(json) as Partial<AdminSessionPayload>;
    if (payload.v !== 1) return null;
    if (typeof payload.email !== "string" || payload.email.length < 1)
      return null;
    if (payload.role !== "super_admin") return null;
    if (typeof payload.iat !== "number") return null;
    return payload as AdminSessionPayload;
  } catch {
    return null;
  }
}

export function getAdminSessionCookieName() {
  return COOKIE_NAME;
}

