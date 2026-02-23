"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/users", label: "Users" },
  { href: "/bots", label: "Bots" },
  { href: "/plans", label: "Plans" },
  { href: "/models", label: "Models" },
  { href: "/billing", label: "Billing" },
  { href: "/reports", label: "Reports" },
  { href: "/infra", label: "Infra" },
  { href: "/notifications", label: "Notifications" },
  { href: "/events", label: "Logs" },
  { href: "/appearance", label: "Appearance" },
  { href: "/settings/general", label: "Settings" },
  { href: "/profile", label: "Profile" },
];

export function AdminNav({ basePath, darkMode = true }: { basePath: string; darkMode?: boolean }) {
  const pathname = usePathname();
  const base = `/${basePath}`;
  const activeClass = darkMode
    ? "border-b-2 border-white text-white bg-white/5"
    : "border-b-2 border-[#777777] text-[#333333] bg-gray-200";
  const inactiveClass = darkMode
    ? "text-[#878ea0] hover:text-white hover:bg-white/5"
    : "text-[#777777] hover:text-[#333333] hover:bg-gray-200";

  return (
    <nav className="flex items-center gap-1 overflow-x-auto">
      {TABS.map(({ href, label }) => {
        const fullHref = `${base}${href}`;
        const isActive =
          href === "/dashboard"
            ? pathname === base || pathname === `${base}/dashboard`
            : pathname.startsWith(fullHref);
        return (
          <Link
            key={href}
            href={fullHref}
            className={`whitespace-nowrap px-3 py-2.5 text-xs font-medium transition-colors ${
              isActive ? activeClass : inactiveClass
            }`}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
