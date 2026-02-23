import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin-guard";

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="admin-card p-5">
      <div className="text-[11px] font-medium text-white/55">{label}</div>
      <div className="mt-2 text-xl font-semibold tracking-tight text-white/90">
        {value}
      </div>
    </div>
  );
}

export default async function AdminInfraPage() {
  await requireAdmin();

  const [totalBots, running, stopped, error, paused, withContainer, withVm] =
    await Promise.all([
      prisma.bot.count(),
      prisma.bot.count({ where: { status: "running" } }),
      prisma.bot.count({ where: { status: "stopped" } }),
      prisma.bot.count({ where: { status: "error" } }),
      prisma.bot.count({ where: { status: "paused" } }),
      prisma.bot.count({ where: { containerId: { not: null } } }),
      prisma.bot.count({ where: { vmId: { not: null } } }),
    ]);

  return (
    <div className="space-y-6">
      <div className="admin-card p-6">
        <div className="text-sm font-semibold">
          Infrastructure Monitoring
        </div>
        <div className="mt-1 text-xs text-white/55">
          MVP: counts from DB. Add real VM CPU/RAM/Disk + alerts later.
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
        <Stat label="Total bots" value={`${totalBots}`} />
        <Stat label="Running" value={`${running}`} />
        <Stat label="Stopped" value={`${stopped}`} />
        <Stat label="Error" value={`${error}`} />
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Stat label="Paused" value={`${paused}`} />
        <Stat label="Bots with containerId" value={`${withContainer}`} />
        <Stat label="Bots with vmId" value={`${withVm}`} />
      </div>
    </div>
  );
}

