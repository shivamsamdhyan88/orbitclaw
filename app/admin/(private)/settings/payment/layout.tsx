"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export default function PaymentSettingsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const base = pathname?.split("/")[1] || "admin";

  const links = [
    { href: `/${base}/settings/payment`, label: "Payment methods" },
    { href: `/${base}/settings/payment/providers`, label: "Providers" },
  ];

  return (
    <div className="space-y-6">
      <nav className="flex gap-4 border-b border-white/10 pb-3">
        {links.map(({ href, label }) => {
          const isActive = pathname === href;
          return (
            <Link
              key={href}
              href={href}
              className={`text-sm font-medium transition ${
                isActive ? "text-[#6C3BFF]" : "text-white/60 hover:text-white/80"
              }`}
            >
              {label}
            </Link>
          );
        })}
      </nav>
      {children}
    </div>
  );
}
