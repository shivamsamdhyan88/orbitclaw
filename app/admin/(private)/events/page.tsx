import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin-guard";

export default async function AdminEventsPage() {
  await requireAdmin();

  const events = await prisma.adminEvent.findMany({
    orderBy: { createdAt: "desc" },
    take: 200,
    select: {
      id: true,
      type: true,
      actorEmail: true,
      message: true,
      createdAt: true,
      userId: true,
      botId: true,
    },
  });

  return (
    <div className="space-y-6">
      <div className="admin-card p-6">
        <div className="text-sm font-semibold">Logs & Events</div>
        <div className="mt-1 text-xs text-white/55">
          MVP event feed for admin actions.
        </div>
      </div>

      <div className="admin-table-wrap">
        <div className="overflow-x-auto">
          <table className="min-w-[950px] w-full border-separate border-spacing-0">
            <thead>
              <tr>
                <th className="px-3 py-2 text-left">Time</th>
                <th className="px-3 py-2 text-left">Type</th>
                <th className="px-3 py-2 text-left">Actor</th>
                <th className="px-3 py-2 text-left">User</th>
                <th className="px-3 py-2 text-left">Bot</th>
                <th className="px-3 py-2 text-left">Message</th>
              </tr>
            </thead>
            <tbody>
              {events.map((e) => (
                <tr key={e.id} className="text-white/80">
                  <td className="px-3 py-2 text-xs">
                    {e.createdAt.toISOString().replace("T", " ").slice(0, 19)}
                  </td>
                  <td className="px-3 py-2 text-xs">{e.type}</td>
                  <td className="px-3 py-2 text-xs">{e.actorEmail}</td>
                  <td className="px-3 py-2 text-xs">
                    <span className="font-mono text-[11px] text-white/65">{e.userId ?? "—"}</span>
                  </td>
                  <td className="px-3 py-2 text-xs">
                    <span className="font-mono text-[11px] text-white/65">{e.botId ?? "—"}</span>
                  </td>
                  <td className="px-3 py-2 text-xs">
                    {e.message ?? "—"}
                  </td>
                </tr>
              ))}
              {events.length === 0 ? (
                <tr>
                  <td className="px-3 py-4 text-xs text-white/55" colSpan={6}>
                    No events yet.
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

