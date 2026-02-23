import Stripe from "stripe";
import { prisma } from "@/lib/prisma";

/** Get Stripe instance. Uses STRIPE_SECRET_KEY from .env first; else Admin → Payments → Stripe. */
export async function getStripe(): Promise<Stripe> {
  let key = (process.env.STRIPE_SECRET_KEY || "").trim();

  if (!key) {
    const row = await prisma.siteSettings.findFirst({
      orderBy: { updatedAt: "desc" },
      select: { stripeSecretKeyEnc: true },
    });
    if (row?.stripeSecretKeyEnc) {
      try {
        key = Buffer.from(row.stripeSecretKeyEnc, "base64").toString("utf-8").trim();
      } catch {
        // Invalid base64
      }
    }
  }

  if (!key) {
    throw new Error(
      "Stripe is not configured. Set STRIPE_SECRET_KEY in .env or add Secret Key in Admin → Settings → Payments"
    );
  }

  return new Stripe(key);
}

export function getAppUrl() {
  return (
    process.env.NEXTAUTH_URL ||
    process.env.APP_URL ||
    "http://localhost:3000"
  );
}

