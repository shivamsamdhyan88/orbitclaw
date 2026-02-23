import { prisma } from "@/lib/prisma";

export type SiteSettingsData = {
  activeThemeSlug: string | null;
  logoUrl: string | null;
  faviconUrl: string | null;
  websiteName: string;
  signupEnabled: boolean;
  resetPasswordEnabled: boolean;
  termsEnabled: boolean;
  termsText: string | null;
  customHeader: string | null;
  customFooter: string | null;
  customSitemap: string | null;
  customRobots: string | null;
  affiliateEnabled: boolean;
  affiliateCommissionPercent: number;
  googleSignInEnabled: boolean;
  loginRateLimitEnabled: boolean;
  loginMaxAttempts: number;
  loginWindowMinutes: number;
  adminBasePath: string | null;
  stripeEnabled: boolean;
  stripePublishableKey: string | null;
  paypalEnabled: boolean;
  paypalClientId: string | null;
  paypalApiUsername: string | null;
  paypalApiPasswordSet: boolean;
  paypalApiSignatureSet: boolean;
  paypalPlanIdStarter: string | null;
  paypalPlanIdPro: string | null;
};

/** Admin-only: secret keys (never returned from getSiteSettings) */
export type SiteSettingsSecrets = {
  stripeSecretKeyEnc?: string | null;
  paypalClientSecretEnc?: string | null;
  paypalApiPasswordEnc?: string | null;
  paypalApiSignatureEnc?: string | null;
};

const DEFAULTS: SiteSettingsData = {
  activeThemeSlug: "default",
  logoUrl: null,
  faviconUrl: null,
  websiteName: "ClawDeploy",
  signupEnabled: true,
  resetPasswordEnabled: true,
  termsEnabled: false,
  termsText: null,
  customHeader: null,
  customFooter: null,
  customSitemap: null,
  customRobots: null,
  affiliateEnabled: false,
  affiliateCommissionPercent: 100,
  googleSignInEnabled: false,
  loginRateLimitEnabled: false,
  loginMaxAttempts: 5,
  loginWindowMinutes: 15,
  adminBasePath: null,
  stripeEnabled: false,
  stripePublishableKey: null,
  paypalEnabled: false,
  paypalClientId: null,
  paypalApiUsername: null,
  paypalApiPasswordSet: false,
  paypalApiSignatureSet: false,
  paypalPlanIdStarter: null,
  paypalPlanIdPro: null,
};

export async function getSiteSettings(): Promise<SiteSettingsData> {
  try {
    const row = await prisma.siteSettings.findFirst({ orderBy: { updatedAt: "desc" } });
    if (!row) return DEFAULTS;
    return {
    activeThemeSlug: row.activeThemeSlug ?? "default",
    logoUrl: row.logoUrl,
    faviconUrl: row.faviconUrl,
    websiteName: row.websiteName ?? DEFAULTS.websiteName,
    signupEnabled: row.signupEnabled,
    resetPasswordEnabled: row.resetPasswordEnabled,
    termsEnabled: row.termsEnabled,
    termsText: row.termsText,
    customHeader: row.customHeader,
    customFooter: row.customFooter,
    customSitemap: row.customSitemap,
    customRobots: row.customRobots,
    affiliateEnabled: row.affiliateEnabled,
    affiliateCommissionPercent: row.affiliateCommissionPercent ?? 100,
    googleSignInEnabled: row.googleSignInEnabled,
    loginRateLimitEnabled: row.loginRateLimitEnabled ?? false,
    loginMaxAttempts: row.loginMaxAttempts ?? 5,
    loginWindowMinutes: row.loginWindowMinutes ?? 15,
    adminBasePath: row.adminBasePath ?? null,
    stripeEnabled: row.stripeEnabled,
    stripePublishableKey: row.stripePublishableKey,
    paypalEnabled: row.paypalEnabled,
    paypalClientId: row.paypalClientId,
    paypalApiUsername: row.paypalApiUsername,
    paypalApiPasswordSet: !!row.paypalApiPasswordEnc,
    paypalApiSignatureSet: !!row.paypalApiSignatureEnc,
    paypalPlanIdStarter: row.paypalPlanIdStarter,
    paypalPlanIdPro: row.paypalPlanIdPro,
  };
  } catch {
    return DEFAULTS;
  }
}

export async function upsertSiteSettings(data: Partial<SiteSettingsData> & Partial<SiteSettingsSecrets>) {
  const existing = await prisma.siteSettings.findFirst();
  const payload: Record<string, unknown> = {};

  if (data.activeThemeSlug !== undefined) payload.activeThemeSlug = data.activeThemeSlug;
  if (data.logoUrl !== undefined) payload.logoUrl = data.logoUrl;
  if (data.faviconUrl !== undefined) payload.faviconUrl = data.faviconUrl;
  if (data.websiteName !== undefined) payload.websiteName = data.websiteName;
  if (data.signupEnabled !== undefined) payload.signupEnabled = data.signupEnabled;
  if (data.resetPasswordEnabled !== undefined) payload.resetPasswordEnabled = data.resetPasswordEnabled;
  if (data.termsEnabled !== undefined) payload.termsEnabled = data.termsEnabled;
  if (data.termsText !== undefined) payload.termsText = data.termsText;
  if (data.customHeader !== undefined) payload.customHeader = data.customHeader;
  if (data.customFooter !== undefined) payload.customFooter = data.customFooter;
  if (data.customSitemap !== undefined) payload.customSitemap = data.customSitemap;
  if (data.customRobots !== undefined) payload.customRobots = data.customRobots;
  if (data.affiliateEnabled !== undefined) payload.affiliateEnabled = data.affiliateEnabled;
  if ((data as { affiliateCommissionPercent?: number }).affiliateCommissionPercent !== undefined)
    (payload as Record<string, unknown>).affiliateCommissionPercent = (data as { affiliateCommissionPercent?: number }).affiliateCommissionPercent;
  if (data.googleSignInEnabled !== undefined) payload.googleSignInEnabled = data.googleSignInEnabled;
  if (data.loginRateLimitEnabled !== undefined) payload.loginRateLimitEnabled = data.loginRateLimitEnabled;
  if ((data as { loginMaxAttempts?: number }).loginMaxAttempts !== undefined) (payload as Record<string, unknown>).loginMaxAttempts = (data as { loginMaxAttempts?: number }).loginMaxAttempts;
  if ((data as { loginWindowMinutes?: number }).loginWindowMinutes !== undefined) (payload as Record<string, unknown>).loginWindowMinutes = (data as { loginWindowMinutes?: number }).loginWindowMinutes;
  if (data.adminBasePath !== undefined) payload.adminBasePath = data.adminBasePath;
  if (data.stripeEnabled !== undefined) payload.stripeEnabled = data.stripeEnabled;
  if (data.stripePublishableKey !== undefined) payload.stripePublishableKey = data.stripePublishableKey;
  if (data.stripeSecretKeyEnc !== undefined) (payload as Record<string, unknown>).stripeSecretKeyEnc = data.stripeSecretKeyEnc;
  if (data.paypalEnabled !== undefined) payload.paypalEnabled = data.paypalEnabled;
  if (data.paypalClientId !== undefined) payload.paypalClientId = data.paypalClientId;
  if (data.paypalClientSecretEnc !== undefined) (payload as Record<string, unknown>).paypalClientSecretEnc = data.paypalClientSecretEnc;
  if (data.paypalApiUsername !== undefined) payload.paypalApiUsername = data.paypalApiUsername;
  if ((data as { paypalApiPasswordEnc?: string | null }).paypalApiPasswordEnc !== undefined) (payload as Record<string, unknown>).paypalApiPasswordEnc = (data as { paypalApiPasswordEnc?: string | null }).paypalApiPasswordEnc;
  if ((data as { paypalApiSignatureEnc?: string | null }).paypalApiSignatureEnc !== undefined) (payload as Record<string, unknown>).paypalApiSignatureEnc = (data as { paypalApiSignatureEnc?: string | null }).paypalApiSignatureEnc;
  if (data.paypalPlanIdStarter !== undefined) payload.paypalPlanIdStarter = data.paypalPlanIdStarter;
  if (data.paypalPlanIdPro !== undefined) payload.paypalPlanIdPro = data.paypalPlanIdPro;

  if (existing) {
    return prisma.siteSettings.update({
      where: { id: existing.id },
      data: payload as never,
    });
  }
  return prisma.siteSettings.create({
    data: { ...DEFAULTS, ...payload } as never,
  });
}
