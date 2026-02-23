import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin-guard";
import { getAdminBasePath } from "@/lib/admin-path";
import { UserActions } from "./UserActions";
import { UserDetailClient } from "./UserDetailClient";

export default async function AdminUserDetailsPage({
  params,
}: {
  params: Promise<{ userId: string }>;
}) {
  await requireAdmin();
  const basePath = await getAdminBasePath();
  const { userId } = await params;
  const id = parseInt(userId, 10);
  if (isNaN(id)) {
    return (
      <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-6">
        <div className="text-sm text-white/70">Invalid user ID.</div>
        <div className="mt-4">
          <Link className="text-xs text-white/60 hover:text-white" href={`/${basePath}/users`}>
            ← Back to users
          </Link>
        </div>
      </div>
    );
  }

  const user = await prisma.user.findUnique({
    where: { id },
    select: {
      id: true,
      email: true,
      name: true,
      createdAt: true,
      lastLoginAt: true,
      plan: true,
      status: true,
      billing: {
        select: { status: true, monthlyAmountCents: true, lastPaymentAt: true },
      },
      bots: {
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          status: true,
          telegramBotUsername: true,
          containerId: true,
          vmId: true,
          selectedModel: true,
        },
      },
    },
  });

  if (!user) {
    return (
      <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-6">
        <div className="text-sm text-white/70">User not found.</div>
        <div className="mt-4">
          <Link className="text-xs text-white/60 hover:text-white" href={`/${basePath}/users`}>
            ← Back to users
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="rounded-[28px] border border-white/10 bg-white/[0.04] p-6 backdrop-blur">
        <Link className="text-xs text-white/60 hover:text-white" href={`/${basePath}/users`}>
          ← Back
        </Link>
        <div className="mt-3 text-sm font-semibold text-white/85">
          User #{user.id}
        </div>
        <div className="mt-1 text-xs text-white/55">
          <span className="font-medium text-white/80">{user.email ?? `#${user.id}`}</span>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 text-xs text-white/60 md:grid-cols-4">
          <div className="rounded-2xl border border-white/10 bg-black/30 p-4">
            <div className="text-[11px] text-white/45">Date Created</div>
            <div className="mt-1 font-medium text-white/80">
              {user.createdAt.toISOString().slice(0, 10)}
            </div>
          </div>
          <div className="rounded-2xl border border-white/10 bg-black/30 p-4">
            <div className="text-[11px] text-white/45">Last Login</div>
            <div className="mt-1 font-medium text-white/80">
              {user.lastLoginAt ? user.lastLoginAt.toISOString().slice(0, 19).replace("T", " ") : "—"}
            </div>
          </div>
          <div className="rounded-2xl border border-white/10 bg-black/30 p-4">
            <div className="text-[11px] text-white/45">Plan</div>
            <div className="mt-1 font-medium text-white/80">{user.plan}</div>
          </div>
          <div className="rounded-2xl border border-white/10 bg-black/30 p-4">
            <div className="text-[11px] text-white/45">Billing</div>
            <div className="mt-1 font-medium text-white/80">
              {user.billing?.status ?? "unpaid"}{" "}
              <span className="text-white/40">·</span>{" "}
              ${(user.billing?.monthlyAmountCents ?? 0) / 100}/mo
            </div>
          </div>
        </div>
      </div>

      <UserDetailClient
        userId={user.id}
        initialName={user.name}
        initialEmail={user.email}
        initialPlan={user.plan}
        initialStatus={user.status}
      />

      <UserActions
        userId={user.id}
        currentStatus={user.status}
        bots={user.bots}
      />
    </div>
  );
}

