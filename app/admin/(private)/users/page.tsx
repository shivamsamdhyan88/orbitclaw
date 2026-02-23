import { requireAdmin } from "@/lib/admin-guard";
import { getAdminBasePath } from "@/lib/admin-path";
import { UsersClient } from "./UsersClient";

export default async function AdminUsersPage() {
  await requireAdmin();
  const basePath = await getAdminBasePath();
  return <UsersClient basePath={basePath} />;
}
