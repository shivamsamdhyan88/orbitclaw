import { headers } from "next/headers";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/user-guard";
import { getSiteSettings } from "@/lib/site-settings";
import { AffiliateClient } from "./AffiliateClient";

async function getBaseUrl() {
  if (typeof window !== "undefined") return "";
  try {
    const h = await headers();
    const host = (h.get("host") ?? "").toString();
    const proto = (h.get("x-forwarded-proto") ?? "https").toString();
    if (host) return `${proto}://${host}`;
  } catch {
    // ignore
  }
  return process.env.NEXTAUTH_URL || "https://example.com";
}

export default async function AffiliatePage() {
  const { user } = await requireUser();
  const settings = await getSiteSettings();

  if (!settings.affiliateEnabled) {
    return (
      <div className="rounded-2xl bg-white/[0.03] p-8 text-center shadow-lg shadow-black/10">
        <div className="text-lg font-medium text-white/80">Affiliate program</div>
        <div className="mt-2 text-sm text-white/55">
          The affiliate program is not available at this time.
        </div>
      </div>
    );
  }

  const [referrals, earnings] = await Promise.all([
    prisma.affiliateReferral.findMany({
      where: { referrerId: user.id },
      orderBy: { createdAt: "desc" },
      take: 20,
      select: {
        id: true,
        commissionCents: true,
        status: true,
        createdAt: true,
        referred: { select: { email: true } },
      },
    }),
    prisma.affiliateReferral.aggregate({
      where: { referrerId: user.id },
      _sum: { commissionCents: true },
    }),
  ]);

  const totalEarnings = (earnings._sum.commissionCents ?? 0) / 100;
  const baseUrl = await getBaseUrl();
  const referralLink = `${baseUrl}/signup?ref=${user.id}`;

  return (
    <div className="space-y-6">
      <div>
        <div className="text-2xl font-semibold tracking-tight text-white/90">
          Affiliation
        </div>
        <div className="mt-1 text-sm text-white/55">
          Share your link and earn when referred users pay
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl bg-white/[0.03] shadow-lg shadow-black/10 p-6 backdrop-blur">
          <div className="text-[11px] font-medium text-white/55">Commission rate</div>
          <div className="mt-1 text-2xl font-semibold text-white/90">
            {settings.affiliateCommissionPercent}%
          </div>
        </div>
        <div className="rounded-2xl bg-white/[0.03] shadow-lg shadow-black/10 p-6 backdrop-blur">
          <div className="text-[11px] font-medium text-white/55">Total earned</div>
          <div className="mt-1 text-2xl font-semibold text-white/90">
            ${totalEarnings.toFixed(2)}
          </div>
        </div>
      </div>

      <div className="rounded-2xl bg-white/[0.03] shadow-lg shadow-black/10 p-6 backdrop-blur">
        <div className="text-sm font-semibold text-white/85">Your referral link</div>
        <AffiliateClient referralLink={referralLink} />
      </div>

      <div className="rounded-[28px] border border-white/10 bg-white/[0.02] p-5">
        <div className="text-xs font-semibold text-white/70">Referral history</div>
        {referrals.length === 0 ? (
          <div className="mt-4 text-sm text-white/50">No referrals yet</div>
        ) : (
          <div className="mt-4 space-y-3">
            {referrals.map((r) => (
              <div
                key={r.id}
                className="flex items-center justify-between rounded-xl bg-white/[0.04] px-4 py-3"
              >
                <div>
                  <div className="text-sm text-white/80">
                    {r.referred.email ?? "—"}
                  </div>
                  <div className="text-[11px] text-white/45">
                    {new Date(r.createdAt).toLocaleDateString()} • {r.status}
                  </div>
                </div>
                <div className="text-sm font-semibold text-white/90">
                  ${(r.commissionCents / 100).toFixed(2)}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
