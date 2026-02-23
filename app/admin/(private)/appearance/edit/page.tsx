import { requireAdmin } from "@/lib/admin-guard";
import { getAdminBasePath } from "@/lib/admin-path";
import { ThemeEditorClient } from "./ThemeEditorClient";

export default async function AppearanceEditPage() {
  await requireAdmin();
  const basePath = await getAdminBasePath();

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <div className="text-lg font-semibold" style={{ color: "var(--admin-text)" }}>
            Edit theme
          </div>
          <div className="text-xs mt-1" style={{ color: "var(--admin-text-muted)" }}>
            Edit theme files. Changes apply when you save.
          </div>
        </div>
      </div>
      <ThemeEditorClient basePath={basePath} />
    </div>
  );
}
