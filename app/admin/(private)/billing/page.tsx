import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin-guard";
import { getAdminBasePath } from "@/lib/admin-path";
import { BillingClient } from "./BillingClient";

export default async function AdminBillingPage() {
  await requireAdmin();
  const basePath = await getAdminBasePath();

  const stripeDashboard = process.env.STRIPE_DASHBOARD_URL || "";

  const users = await prisma.user.findMany({
    orderBy: { createdAt: "desc" },
    take: 200,
    select: {
      id: true,
      email: true,
      createdAt: true,
      plan: true,
      status: true,
      billing: {
        select: { status: true, monthlyAmountCents: true, lastPaymentAt: true },
      },
    },
  });

  return (
    <div className="space-y-4">
      <div className="admin-card p-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-sm font-semibold text-white/90">Payments & Billing</div>
            <div className="mt-1 text-xs text-white/55">
              MVP: show billing fields stored in DB. Stripe webhooks come next.
            </div>
          </div>
          <div className="flex items-center gap-3">
            <BillingClient users={users.map((u) => ({ id: u.id, email: u.email }))} />
            {stripeDashboard ? (
              <Link
                href={stripeDashboard}
                target="_blank"
                className="admin-btn"
              >
                Open Stripe Dashboard
              </Link>
            ) : (
              <div className="text-[11px] text-white/45">
                Set <span className="font-mono text-white/60">STRIPE_DASHBOARD_URL</span> to show link
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="admin-table-wrap">
        <div className="overflow-x-auto">
          <table className="min-w-[980px] w-full border-separate border-spacing-0">
          <thead>
            <tr className="text-left text-[11px] font-medium">
              <th className="px-3 py-2">User</th>
              <th className="px-3 py-2">Plan</th>
              <th className="px-3 py-2">User status</th>
              <th className="px-3 py-2">Billing status</th>
              <th className="px-3 py-2">Monthly</th>
              <th className="px-3 py-2">Last payment</th>
              <th className="px-3 py-2">Signup</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className="text-white/85 hover:bg-[#28292e]">
                <td className="px-3 py-2 text-xs">
                  <Link
                    href={`/${basePath}/users/${encodeURIComponent(u.id)}`}
                    className="text-white/85 hover:text-white"
                  >
                    {u.email ?? u.id}
                  </Link>
                </td>
                <td className="px-3 py-2 text-xs">{u.plan}</td>
                <td className="px-3 py-2 text-xs">{u.status}</td>
                <td className="px-3 py-2 text-xs">
                  {u.billing?.status ?? "unpaid"}
                </td>
                <td className="px-3 py-2 text-xs">
                  ${(u.billing?.monthlyAmountCents ?? 0) / 100}/mo
                </td>
                <td className="px-3 py-2 text-xs">
                  {u.billing?.lastPaymentAt
                    ? u.billing.lastPaymentAt.toISOString().slice(0, 10)
                    : "—"}
                </td>
                <td className="px-3 py-2 text-xs">
                  {u.createdAt.toISOString().slice(0, 10)}
                </td>
              </tr>
            ))}
            {users.length === 0 ? (
              <tr>
                <td className="px-3 py-4 text-xs text-white/55" colSpan={7}>
                  No users yet.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
        </div>
      </div>
    </div>
  );
}

