import { requireUser } from "@/lib/user-guard";
import { SettingsClient } from "./SettingsClient";

export default async function UserSettingsPage() {
  const { user } = await requireUser();

  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-white/[0.03] shadow-lg shadow-black/10 p-6 backdrop-blur">
        <div className="text-lg font-semibold tracking-tight text-white/90">
          Settings
        </div>
        <div className="mt-1 text-sm text-white/55">
          Account security and preferences
        </div>
      </div>

      <div className="rounded-2xl bg-white/[0.03] shadow-lg shadow-black/10 p-6 backdrop-blur">
        <div className="text-sm font-semibold text-white/85">Account</div>
        <div className="mt-3 space-y-2 text-sm text-white/70">
          <div>
            Email: <span className="font-medium text-white/85">{user.email ?? "—"}</span>
          </div>
          <div>
            Plan: <span className="font-medium text-white/85 capitalize">{user.plan}</span>
          </div>
          <div>
            Status: <span className="font-medium text-white/85">{user.status}</span>
          </div>
        </div>
      </div>

      <SettingsClient />
    </div>
  );
}
