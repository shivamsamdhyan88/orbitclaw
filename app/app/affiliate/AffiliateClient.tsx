"use client";

import { useState } from "react";

export function AffiliateClient({ referralLink }: { referralLink: string }) {
  const [copied, setCopied] = useState(false);

  async function copyLink() {
    await navigator.clipboard.writeText(referralLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="mt-3 flex gap-2">
      <input
        type="text"
        readOnly
        value={referralLink}
        className="flex-1 rounded-xl bg-white/[0.06] px-4 py-2 text-sm text-white/80"
      />
      <button
        type="button"
        onClick={copyLink}
        className="rounded-xl bg-emerald-500/20 px-4 py-2 text-sm font-semibold text-emerald-300 hover:bg-emerald-500/30 transition"
      >
        {copied ? "Copied!" : "Copy"}
      </button>
    </div>
  );
}
