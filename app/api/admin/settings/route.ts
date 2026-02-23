import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-guard";
import { upsertSiteSettings, getSiteSettings } from "@/lib/site-settings";

export async function GET() {
  await requireAdmin();
  const settings = await getSiteSettings();
  return NextResponse.json(settings);
}

export async function POST(req: Request) {
  await requireAdmin();
  let body: Record<string, unknown>;
  try {
    body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }
  try {
    await upsertSiteSettings({
      logoUrl: body.logoUrl as string | null | undefined,
      faviconUrl: body.faviconUrl as string | null | undefined,
      websiteName: body.websiteName as string | undefined,
      signupEnabled: body.signupEnabled as boolean | undefined,
      resetPasswordEnabled: body.resetPasswordEnabled as boolean | undefined,
      termsEnabled: body.termsEnabled as boolean | undefined,
      termsText: body.termsText as string | null | undefined,
      customHeader: body.customHeader as string | null | undefined,
      customFooter: body.customFooter as string | null | undefined,
      customSitemap: body.customSitemap as string | null | undefined,
      customRobots: body.customRobots as string | null | undefined,
      affiliateEnabled: body.affiliateEnabled as boolean | undefined,
      affiliateCommissionPercent: body.affiliateCommissionPercent as number | undefined,
      googleSignInEnabled: body.googleSignInEnabled as boolean | undefined,
      loginRateLimitEnabled: body.loginRateLimitEnabled as boolean | undefined,
      loginMaxAttempts: body.loginMaxAttempts as number | undefined,
      loginWindowMinutes: body.loginWindowMinutes as number | undefined,
      adminBasePath: body.adminBasePath as string | null | undefined,
      stripeEnabled: body.stripeEnabled as boolean | undefined,
      stripePublishableKey: body.stripePublishableKey as string | null | undefined,
      stripeSecretKeyEnc: body.stripeSecretKeyEnc as string | null | undefined,
      paypalEnabled: body.paypalEnabled as boolean | undefined,
      paypalClientId: body.paypalClientId as string | null | undefined,
      paypalClientSecretEnc: body.paypalClientSecretEnc as string | null | undefined,
      paypalApiUsername: body.paypalApiUsername as string | null | undefined,
      paypalApiPasswordEnc: body.paypalApiPasswordEnc as string | null | undefined,
      paypalApiSignatureEnc: body.paypalApiSignatureEnc as string | null | undefined,
      paypalPlanIdStarter: body.paypalPlanIdStarter as string | null | undefined,
      paypalPlanIdPro: body.paypalPlanIdPro as string | null | undefined,
    });
    return NextResponse.json({ ok: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to save settings";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
