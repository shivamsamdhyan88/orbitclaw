"use client";

import { useDeployModal } from "../DeployModalContext";

export function AgentsClient({ className }: { className?: string }) {
  const { openDeployModal } = useDeployModal();

  return (
    <button
      type="button"
      onClick={openDeployModal}
      className={`inline-flex items-center justify-center gap-2 rounded-xl bg-[#1e1e1e] px-4 py-2 text-sm font-semibold text-white hover:bg-[#333333] transition shadow-sm ${className ?? ""}`}
    >
      <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <path d="M12 5v14M5 12h14" strokeLinecap="round" />
      </svg>
      Add Agent
    </button>
  );
}
