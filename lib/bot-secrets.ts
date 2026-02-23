import { seal, unseal } from "@/lib/crypto-seal";

function keyMaterial() {
  return (
    process.env.APP_ENCRYPTION_KEY ||
    process.env.NEXTAUTH_SECRET ||
    "dev-only-secret-change-me"
  );
}

export function sealBotToken(token: string) {
  return seal(token, keyMaterial());
}

export function unsealBotToken(sealed: string) {
  return unseal(sealed, keyMaterial());
}

