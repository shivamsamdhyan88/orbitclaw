import crypto from "node:crypto";

function getKey(keyMaterial?: string): Buffer {
  // Derive a stable 32-byte key from secret material.
  const material =
    keyMaterial ||
    process.env.ADMIN_TOTP_ENCRYPTION_KEY ||
    process.env.ADMIN_SESSION_SECRET ||
    process.env.NEXTAUTH_SECRET ||
    "dev-only-secret-change-me";
  return crypto.createHash("sha256").update(material, "utf8").digest();
}

export function seal(plaintext: string, keyMaterial?: string): string {
  const key = getKey(keyMaterial);
  const iv = crypto.randomBytes(12); // recommended for GCM
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const ciphertext = Buffer.concat([
    cipher.update(plaintext, "utf8"),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();
  return [
    iv.toString("base64"),
    ciphertext.toString("base64"),
    tag.toString("base64"),
  ].join(".");
}

export function unseal(sealed: string, keyMaterial?: string): string | null {
  try {
    const [ivB64, ctB64, tagB64] = sealed.split(".");
    if (!ivB64 || !ctB64 || !tagB64) return null;
    const iv = Buffer.from(ivB64, "base64");
    const ciphertext = Buffer.from(ctB64, "base64");
    const tag = Buffer.from(tagB64, "base64");

    const key = getKey(keyMaterial);
    const decipher = crypto.createDecipheriv("aes-256-gcm", key, iv);
    decipher.setAuthTag(tag);
    const plaintext = Buffer.concat([
      decipher.update(ciphertext),
      decipher.final(),
    ]).toString("utf8");
    return plaintext;
  } catch {
    return null;
  }
}

