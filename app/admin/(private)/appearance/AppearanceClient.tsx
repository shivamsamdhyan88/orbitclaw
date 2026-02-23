"use client";

import Link from "next/link";

export function AppearanceClient({ basePath }: { basePath: string }) {
  return (
    <div className="admin-card p-6">
      <div className="text-sm font-semibold mb-2" style={{ color: "var(--admin-text)" }}>
        Theme
      </div>
      <div className="text-xs mb-4" style={{ color: "var(--admin-text-muted)" }}>
        Edit your site layout, header, footer, and styles.
      </div>
      <Link
        href={`/${basePath}/appearance/edit`}
        className="admin-btn-primary inline-flex items-center gap-2 px-4 py-2"
      >
        Edit theme
      </Link>
    </div>
  );
}
