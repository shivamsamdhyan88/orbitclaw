import { requireAdmin } from "@/lib/admin-guard";
import { ReportsClient } from "./ReportsClient";

export default async function AdminReportsPage() {
  await requireAdmin();
  return (
    <div className="space-y-4">
      <ReportsClient />
    </div>
  );
}
