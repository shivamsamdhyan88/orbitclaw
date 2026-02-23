"use client";

import { useDeployModal } from "./DeployModalContext";

function BoltIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
      <path d="M13 2 3 14h8l-1 8 11-14h-8l0-6Z" fill="currentColor" opacity="0.9" />
    </svg>
  );
}

function ArrowRightIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
      <path d="M5 12h12" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M13 6l6 6-6 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function DashboardClient() {
  const { openDeployModal } = useDeployModal();

  return (
    <button
      type="button"
      onClick={openDeployModal}
      className="mx-auto mt-6 inline-flex items-center justify-center gap-2 rounded-xl bg-[#6C3BFF] px-5 py-3 text-sm font-semibold text-white hover:bg-[#8A63FF] transition"
    >
      <BoltIcon className="h-5 w-5" />
      Deploy agent
      <ArrowRightIcon className="h-5 w-5" />
    </button>
  );
}
