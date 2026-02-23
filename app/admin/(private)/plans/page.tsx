import { requireAdmin } from "@/lib/admin-guard";
import { prisma } from "@/lib/prisma";
import { PlansClient } from "./PlansClient";

export default async function AdminPlansPage() {
  await requireAdmin();
  const plans = await prisma.plan.findMany({
    orderBy: { sortOrder: "asc" },
  });
  return <PlansClient initialPlans={plans} />;
}
