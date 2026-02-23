import { requireAdmin } from "@/lib/admin-guard";
import { getAdminBasePath } from "@/lib/admin-path";
import { AppearanceClient } from "./AppearanceClient";

export default async function AdminAppearancePage() {
  await requireAdmin();
  const basePath = await getAdminBasePath();

  return (
    <div className="space-y-6">
      <div>
        <div className="text-lg font-semibold" style={{ color: "var(--admin-text)" }}>
          Appearance
        </div>
        <div className="text-xs mt-1" style={{ color: "var(--admin-text-muted)" }}>
          Edit your theme layout, header, footer, and styles.
        </div>
      </div>
      <AppearanceClient basePath={basePath} />
    </div>
  );
}
