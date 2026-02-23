import { NextResponse } from "next/server";
import { getSiteSettings } from "@/lib/site-settings";

export async function GET() {
  const settings = await getSiteSettings();
  const hasStripeKey = !!process.env.STRIPE_SECRET_KEY?.trim();
  return NextResponse.json({
    stripeEnabled: settings.stripeEnabled || hasStripeKey,
    paypalEnabled: settings.paypalEnabled,
  });
}
