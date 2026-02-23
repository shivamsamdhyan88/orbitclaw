"use client";

import Link from "next/link";

const LOW_BALANCE_THRESHOLD = 1000; // credits

export function CreditBalanceCard({
  usdEquivalent,
  credits,
}: {
  usdEquivalent: number;
  credits: number;
}) {
  const isLowBalance = credits < LOW_BALANCE_THRESHOLD;

  return (
    <div className="rounded-2xl oc-card-outline bg-transparent p-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex items-start gap-3">
          <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white/[0.06] text-[#EAEAEA]/70">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="h-5 w-5">
              <rect x="2" y="5" width="20" height="14" rx="2" />
              <path d="M2 10h20" />
            </svg>
          </div>
          <div>
            <div className="text-sm font-medium text-[#EAEAEA]/70">Credit Balance</div>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="text-3xl font-bold text-[#EAEAEA]">
                ${usdEquivalent.toFixed(2)}
              </span>
              <span className="text-sm text-[#EAEAEA]/55">
                ({credits.toLocaleString()} credits)
              </span>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-4">
          {isLowBalance && (
            <div className="flex items-center gap-2 text-amber-400">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-5 w-5">
                <circle cx="12" cy="12" r="10" />
                <path d="M12 8v4M12 16h.01" />
              </svg>
              <span className="text-sm font-medium">Low balance</span>
            </div>
          )}
          <Link
            href="#buy-credits"
            className="inline-flex items-center justify-center rounded-xl bg-[#1c2129] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#252b33]"
          >
            Add Credits
          </Link>
        </div>
      </div>
    </div>
  );
}
