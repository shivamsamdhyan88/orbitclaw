import Link from "next/link";
import { unstable_noStore } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/user-guard";
import { getSiteSettings } from "@/lib/site-settings";
import { CreditBalanceCard } from "./CreditBalanceCard";
import { BuyCreditsSection } from "./BuyCreditsSection";

export const dynamic = "force-dynamic";

export default async function UserBillingPage() {
  unstable_noStore();
  const { user } = await requireUser();

  const [aiCredits, invoices, creditPacks, settings] = await Promise.all([
    prisma
      .$queryRaw<[{ credits: number | null; balanceCents: number | null }]>`
        SELECT credits, "balanceCents" FROM "UserAICredits" WHERE "userId" = ${user.id}
      `
      .then((r) => r[0] ?? null),
    prisma.invoice.findMany({
      where: { userId: user.id, status: "paid" },
      orderBy: { createdAt: "desc" },
      take: 20,
      select: {
        id: true,
        amountCents: true,
        status: true,
        description: true,
        createdAt: true,
      },
    }),
    prisma.creditPack.findMany({
      where: { active: true },
      orderBy: { sortOrder: "asc" },
      select: { id: true, priceCents: true, credits: true, isPopular: true },
    }),
    getSiteSettings(),
  ]);

  const credits = aiCredits?.credits ?? (aiCredits?.balanceCents ? Math.round((aiCredits.balanceCents / 100) * 1000) : 0);
  const usdEquivalent = credits / 1000;

  return (
    <div className="space-y-6">
      {/* Step 1: Billing header - no box, left aligned */}
      <div>
        <div className="text-2xl font-semibold tracking-tight text-[#EAEAEA]">
          Billing
        </div>
        <div className="mt-1 text-sm text-[#EAEAEA]/55">
          Your plan, credits, and payment history.
        </div>
      </div>

      {/* Credit Balance card - per screenshot */}
      <CreditBalanceCard
        usdEquivalent={usdEquivalent}
        credits={credits}
      />

      {/* Buy Credits section - per screenshot */}
      <BuyCreditsSection
        creditPacks={creditPacks.length > 0 ? creditPacks : [
          { id: "1", priceCents: 1000, credits: 10000, isPopular: false },
          { id: "2", priceCents: 2500, credits: 25000, isPopular: true },
          { id: "3", priceCents: 5000, credits: 50000, isPopular: false },
          { id: "4", priceCents: 10000, credits: 100000, isPopular: false },
        ]}
        stripeEnabled={settings.stripeEnabled}
        paypalEnabled={settings.paypalEnabled}
      />

      {/* Payment history - keep as requested */}
      <div id="payment-history" className="rounded-2xl oc-card-outline bg-transparent p-6">
        <div className="text-sm font-semibold text-[#EAEAEA]/85">Payment history</div>
        <div className="mt-1 text-xs text-[#EAEAEA]/45">Completed payments only</div>
        {invoices.length === 0 ? (
          <div className="mt-4 text-sm text-[#EAEAEA]/50">No completed payments yet</div>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="bg-[#f8fafc] border-b border-black/10 text-left">
                  <th className="py-4 px-5 font-semibold text-[#1e1e1e]">
                    <span className="inline-flex items-center gap-1.5">
                      Date
                      <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-black/5 text-[10px] font-medium text-[#666666]">↕</span>
                    </span>
                  </th>
                  <th className="py-4 px-5 font-semibold text-[#1e1e1e]">
                    <span className="inline-flex items-center gap-1.5">
                      Amount
                      <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-black/5 text-[10px] font-medium text-[#666666]">↕</span>
                    </span>
                  </th>
                  <th className="py-4 px-5 font-semibold text-[#1e1e1e]">
                    <span className="inline-flex items-center gap-1.5">
                      Status
                      <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-black/5 text-[10px] font-medium text-[#666666]">↕</span>
                    </span>
                  </th>
                  <th className="py-4 px-5 font-semibold text-[#1e1e1e]">
                    <span className="inline-flex items-center gap-1.5">
                      Description
                      <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-black/5 text-[10px] font-medium text-[#666666]">↕</span>
                    </span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {invoices.map((inv) => (
                  <tr key={inv.id} className="border-b border-black/10 hover:bg-black/[0.02] transition">
                    <td className="py-3.5 px-5 text-[#EAEAEA]/80">
                      {new Date(inv.createdAt).toLocaleDateString()}
                    </td>
                    <td className="py-3.5 px-5 text-[#EAEAEA]/80">
                      ${(inv.amountCents / 100).toFixed(2)}
                    </td>
                    <td className="py-3.5 px-5">
                      <span className="rounded-full px-2 py-0.5 text-xs bg-emerald-500/20 text-emerald-200">
                        {inv.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-5 text-[#EAEAEA]/55">{inv.description ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
