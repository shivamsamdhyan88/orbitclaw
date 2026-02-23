"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import { useDeployModal } from "./DeployModalContext";
import { NotificationBell } from "./NotificationBell";

function cx(...classes: Array<string | false | undefined | null>) {
  return classes.filter(Boolean).join(" ");
}

function PlusIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
      <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

function HouseIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
      <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
      <path d="M9 22V12h6v10" />
    </svg>
  );
}

function UsersIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  );
}

function CreditCardIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
      <rect x="2" y="5" width="20" height="14" rx="2" />
      <path d="M2 10h20" />
    </svg>
  );
}

function ShareIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
      <path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8" />
      <polyline points="16 6 12 2 8 6" />
      <line x1="12" y1="2" x2="12" y2="15" />
    </svg>
  );
}

function GearIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
    </svg>
  );
}

function LockIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
      <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
    </svg>
  );
}

function ChevronDownIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
      <path d="M6 9l6 6 6-6" />
    </svg>
  );
}

function LogOutIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <polyline points="16 17 21 12 16 7" />
      <line x1="21" y1="12" x2="9" y2="12" />
    </svg>
  );
}

function NavLink({
  href,
  label,
  icon: Icon,
}: {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}) {
  const pathname = usePathname();
  const active = pathname === href || (href !== "/app" && pathname.startsWith(href));
  return (
    <Link
      href={href}
      className={cx(
        "flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm transition",
        active
          ? "nav-link-active bg-[#dcfce7] text-[#166534]"
          : "text-[#1e1e1e]/80 hover:bg-black/[0.04] hover:text-[#1e1e1e]"
      )}
    >
      <Icon className="h-5 w-5 shrink-0" />
      <span>{label}</span>
    </Link>
  );
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <div className="px-3 py-2 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#EAEAEA]/35">
      {children}
    </div>
  );
}

export function UserShell({
  email,
  logoUrl,
  websiteName = "StartClaw",
  plan = "free",
  children,
  aiCredits = 0,
  botCount = 0,
}: {
  email: string;
  logoUrl?: string | null;
  websiteName?: string;
  plan?: string;
  children: React.ReactNode;
  aiCredits?: number;
  botCount?: number;
}) {
  const { openDeployModal } = useDeployModal();

  return (
    <div className="flex min-h-screen overflow-hidden star-bg text-white">
      {/* Left sidebar - fixed, full height, hidden on mobile */}
      <aside className="hidden h-screen w-[220px] shrink-0 flex-col border-r border-white/[0.06] md:flex md:fixed md:left-0 md:top-0 md:z-10">
        <div className="shrink-0 flex flex-col p-4">
          <Link href="/app" className="flex items-center min-w-0">
            {logoUrl ? (
              <img src={logoUrl} alt={websiteName || "Logo"} className="h-9 w-9 rounded-2xl object-contain" />
            ) : (
              <span className="min-w-0 truncate text-sm font-semibold tracking-tight text-[#1e1e1e]">
                {websiteName || "OpenClaw"}
              </span>
            )}
          </Link>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto px-3 py-2">
          <button
            type="button"
            onClick={openDeployModal}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-white/[0.06] px-3 py-2.5 text-sm font-medium text-[#EAEAEA] transition hover:bg-white/[0.1]"
          >
            <PlusIcon className="h-4 w-4" />
            Add Agent
          </button>

          <div className="mt-6 space-y-1">
            <SectionLabel>Menu</SectionLabel>
            <NavLink href="/app" label="Dashboard" icon={HouseIcon} />
            <NavLink href="/app/agents" label="Agents" icon={UsersIcon} />
          </div>

          <div className="mt-6 space-y-1">
            <SectionLabel>Explore</SectionLabel>
            <NavLink href="/app/billing" label="Billing" icon={CreditCardIcon} />
            <NavLink href="/app/affiliate" label="Affiliation" icon={ShareIcon} />
            <NavLink href="/app/settings" label="Settings" icon={GearIcon} />
          </div>
        </div>

        <div className="shrink-0 border-t border-white/[0.06] p-4">
          <div className="rounded-2xl bg-transparent oc-card-outline p-3">
            <div className="text-[10px] text-[#EAEAEA]/45">AI credits</div>
            <div className="mt-3 text-lg font-semibold text-[#EAEAEA]">
              {(aiCredits / 1000).toFixed(2)} USD
            </div>
            <div className="mt-1 text-[10px] text-[#EAEAEA]/45">
              {aiCredits.toLocaleString()} credits
            </div>
            <div className="mt-1 text-[10px] text-[#EAEAEA]/45">
              {botCount} agent{botCount !== 1 ? "s" : ""}
            </div>
            <Link
              href="/app/billing"
              className="mt-3 inline-flex w-full items-center justify-center rounded-xl bg-[#6C3BFF] px-3 py-2 text-xs font-medium text-white hover:bg-[#8A63FF] transition"
            >
              Add credits
            </Link>
          </div>
          <div className="mt-3 flex items-center gap-3">
            <div
              className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-white/[0.08] text-xs font-semibold text-[#EAEAEA]"
              title={email}
            >
              {email.slice(0, 1).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate text-xs font-medium text-[#EAEAEA]">
                {email.split("@")[0]}
              </div>
              <div className="truncate text-[10px] text-[#EAEAEA]/45">{email}</div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => signOut({ callbackUrl: "/" })}
            className="mt-4 flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs text-[#EAEAEA]/60 hover:bg-white/[0.06] hover:text-[#EAEAEA] transition"
          >
            <LogOutIcon className="h-4 w-4" />
            Log out
          </button>
        </div>
      </aside>

      {/* Main content area - offset for fixed sidebar on desktop */}
      <div className="flex min-w-0 flex-1 flex-col md:ml-[220px]">
        {/* Top header bar */}
        <header className="shrink-0 flex items-center gap-4 border-b border-white/[0.06] px-6 py-4">
          <Link
            href="/app/billing"
            className="plan-selector flex items-center gap-3 rounded-xl px-3 py-2 transition hover:bg-white/[0.06]"
          >
            <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-white/[0.08]">
              <LockIcon className="h-4 w-4 text-[#1e1e1e]" />
            </div>
            <div className="min-w-0 text-left">
              <div className="truncate text-sm font-semibold text-[#1e1e1e] capitalize">
                {plan} plan
              </div>
              <div className="text-[11px] text-[#666666]">Upgrade</div>
            </div>
            <ChevronDownIcon className="h-4 w-4 shrink-0 text-[#666666]" />
          </Link>
          <div className="min-w-0 flex-1" />
          <NotificationBell />
          <button
            type="button"
            onClick={openDeployModal}
            className="inline-flex items-center gap-2 rounded-xl bg-[#1e1e1e] px-4 py-2 text-sm font-semibold text-white hover:bg-[#333333] transition"
          >
            <PlusIcon className="h-5 w-5" />
            Add Agent
          </button>
          <div
            className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white/[0.06] text-sm font-semibold text-[#EAEAEA]"
            aria-label="User menu"
            title={email}
          >
            {email.slice(0, 1).toUpperCase()}
          </div>
        </header>

        <main className="min-h-0 flex-1 overflow-auto px-6 py-6">{children}</main>
      </div>
    </div>
  );
}
