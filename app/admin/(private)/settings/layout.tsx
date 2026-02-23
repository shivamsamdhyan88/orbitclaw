import SettingsNav from "./SettingsNav";
import { getAdminBasePath } from "@/lib/admin-path";

export default async function SettingsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const basePath = await getAdminBasePath();
  return (
    <div className="flex gap-6">
      <SettingsNav basePath={basePath} />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
