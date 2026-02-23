import { requireAdmin } from "@/lib/admin-guard";
import { DashboardClient } from "./DashboardClient";

export default async function AdminDashboardPage() {
  await requireAdmin();

  return <DashboardClient />;
}
