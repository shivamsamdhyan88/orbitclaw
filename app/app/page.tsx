import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/user-guard";
import { getSiteSettings } from "@/lib/site-settings";
import { DashboardClient } from "./DashboardClient";

function displayNameFromEmail(email?: string | null) {
  if (!email) return "there";
  const at = email.indexOf("@");
  const raw = (at === -1 ? email : email.slice(0, at)).trim();
  return raw.length ? raw : "there";
}

export default async function UserDashboardPage() {
  const { user } = await requireUser();
  const settings = await getSiteSettings();

  const [
    plans,
    referralCount,
    referralEarnings,
  ] = await Promise.all([
    prisma.plan.findMany({
      where: { active: true },
      orderBy: { sortOrder: "asc" },
      select: { id: true, name: true, slug: true, priceUsd: true, interval: true },
    }),
    prisma.affiliateReferral.count({ where: { referrerId: user.id } }),
    prisma.affiliateReferral.aggregate({
      where: { referrerId: user.id },
      _sum: { commissionCents: true },
    }),
  ]);

  const name = displayNameFromEmail(user.email);

  return (
    <div className="space-y-8">
      {/* Welcome section */}
      <div>
        <div className="text-3xl font-semibold tracking-tight text-[#1e1e1e]">
          Hello, {name}
        </div>
        <div className="mt-1 text-base text-[#666666]">
          How can I help you?
        </div>
      </div>

      {user.status !== "active" ? (
        <div className="rounded-xl bg-amber-500/10 p-5 text-sm text-amber-100">
          Your account status is{" "}
          <span className="font-semibold">{user.status}</span>. Bot actions may be
          limited until you&apos;re active.
        </div>
      ) : null}

      {/* Deploy section - with gradient border like Templates */}
      <div>
        <div className="mb-4 flex items-center justify-between">
          <div className="text-sm font-semibold text-[#1e1e1e]">Deploy agent</div>
        </div>
        <div className="rounded-2xl oc-gradient-border bg-transparent p-6 md:p-10">
          <div className="mx-auto max-w-[560px] text-center">
            <div className="text-2xl font-semibold tracking-tight text-[#1e1e1e] md:text-3xl">
              Deploy an AI agent
            </div>
            <div className="mt-2 text-sm leading-relaxed text-[#666666]">
              Pick a model, connect your Telegram bot, and deploy to a dedicated server in under 2 minutes.
            </div>

            <DashboardClient />

            <div className="mt-8 grid grid-cols-1 gap-3 text-left sm:grid-cols-3">
              <div className="rounded-xl bg-transparent p-4 transition hover:bg-white/[0.06] oc-card-outline">
                <div className="text-xs font-semibold text-[#1e1e1e]">One-click deploy</div>
                <div className="mt-1 text-[11px] text-[#666666]">No config needed</div>
              </div>
              <div className="rounded-xl bg-transparent p-4 transition hover:bg-white/[0.06] oc-card-outline">
                <div className="text-xs font-semibold text-[#1e1e1e]">Isolated server</div>
                <div className="mt-1 text-[11px] text-[#666666]">Your agent, your VM</div>
              </div>
              <div className="rounded-xl bg-transparent p-4 transition hover:bg-white/[0.06] oc-card-outline">
                <div className="text-xs font-semibold text-[#1e1e1e]">24/7 uptime</div>
                <div className="mt-1 text-[11px] text-[#666666]">Always running</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {settings.affiliateEnabled ? (
        <div>
          <div className="mb-4 text-sm font-semibold text-[#1e1e1e]">Invite & earn</div>
          <div className="rounded-2xl bg-transparent oc-card-outline p-4 md:p-5">
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <div className="flex items-start gap-3">
                <div className="grid h-10 w-10 place-items-center rounded-xl bg-white/[0.06] text-sm font-semibold text-[#1e1e1e]">
                  i
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-[#1e1e1e]">
                    Invite friends, earn credits
                  </div>
                  <div className="mt-1 text-xs text-[#666666]">
                    Share your link — when they pay, you get a commission. No limit.
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Link
                  href="/app/affiliate"
                  className="inline-flex items-center justify-center rounded-xl bg-[#6C3BFF]/20 px-3 py-2 text-xs font-semibold text-[#6C3BFF] hover:bg-[#6C3BFF]/30 transition"
                >
                  Get link
                </Link>
                <Link
                  href="/app/affiliate"
                  className="inline-flex items-center justify-center rounded-xl bg-[#ececec] px-3 py-2 text-xs font-semibold text-[#4a4a4a] hover:bg-white transition"
                >
                  Details
                </Link>
              </div>
              {(referralCount > 0 || (referralEarnings._sum.commissionCents ?? 0) > 0) && (
                <div className="mt-4 flex gap-4 text-xs text-[#666666]">
                  <span>{referralCount} referrals</span>
                  <span>${((referralEarnings._sum.commissionCents ?? 0) / 100).toFixed(2)} earned</span>
                </div>
              )}
            </div>
          </div>
        </div>
      ) : null}

      {plans.length > 0 && (
        <div>
          <div className="mb-4 text-sm font-semibold text-[#1e1e1e]">Plans</div>
          <div className="rounded-2xl bg-transparent oc-card-outline p-5">
            <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-3">
              {plans.map((p) => (
                <Link
                  key={p.id}
                  href="/app/billing"
                  className="rounded-xl bg-transparent p-4 transition hover:bg-white/[0.06] oc-card-outline"
                >
                  <div className="text-sm font-semibold text-[#1e1e1e]">{p.name}</div>
                  <div className="mt-1 text-xs text-[#666666]">
                    ${(p.priceUsd ?? 0).toFixed(0)}
                    {p.interval === "monthly" ? "/mo" : ""}
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
