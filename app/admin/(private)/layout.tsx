import { requireAdmin } from "@/lib/admin-guard";
import { getAdminBasePath } from "@/lib/admin-path";
import { AdminShell } from "./AdminShell";

export default async function AdminPrivateLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const admin = await requireAdmin();
  const basePath = await getAdminBasePath();

  return (
    <AdminShell basePath={basePath} email={admin.email ?? ""}>
      {children}
    </AdminShell>
  );
}
