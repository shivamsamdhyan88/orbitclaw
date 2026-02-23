"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export default function SettingsNav({ basePath = "admin" }: { basePath?: string }) {
  const pathname = usePathname();

  const links = [
    { href: `/${basePath}/settings/general`, label: "General" },
    { href: `/${basePath}/settings/modules`, label: "Modules" },
    { href: `/${basePath}/settings/payment`, label: "Payments" },
    { href: `/${basePath}/settings/auth`, label: "Auth" },
    { href: `/${basePath}/settings/integrations`, label: "Integrations" },
  ];

  return (
    <aside className="w-52 shrink-0">
      <nav className="flex flex-col gap-0.5">
        {links.map(({ href, label }) => {
          const isActive = pathname === href;
          return (
            <Link
              key={href}
              href={href}
              className={`admin-nav-link ${isActive ? "admin-nav-link-active" : ""}`}
            >
              {label}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
