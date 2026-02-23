"use client";

import { useState, useEffect } from "react";

type LoginEntry = {
  id: string;
  ip: string | null;
  userAgent: string | null;
  location: string | null;
  createdAt: string;
};

export function UserDetailClient({
  userId,
  initialName,
  initialEmail,
  initialPlan,
  initialStatus,
}: {
  userId: number;
  initialName: string | null;
  initialEmail: string | null;
  initialPlan: string;
  initialStatus: string;
}) {
  const [editMode, setEditMode] = useState(false);
  const [name, setName] = useState(initialName ?? "");
  const [email, setEmail] = useState(initialEmail ?? "");
  const [plan, setPlan] = useState(initialPlan);
  const [status, setStatus] = useState(initialStatus);
  const [editBusy, setEditBusy] = useState(false);
  const [editMsg, setEditMsg] = useState<string | null>(null);

  const [passwordMode, setPasswordMode] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [pwBusy, setPwBusy] = useState(false);
  const [pwMsg, setPwMsg] = useState<string | null>(null);

  const [historyMode, setHistoryMode] = useState(false);
  const [history, setHistory] = useState<LoginEntry[]>([]);
  const [historyIp, setHistoryIp] = useState("");
  const [historyLoading, setHistoryLoading] = useState(false);

  async function onSaveEdit(e: React.FormEvent) {
    e.preventDefault();
    setEditMsg(null);
    setEditBusy(true);
    try {
      const res = await fetch("/api/admin/users/update", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ userId, name: name || null, email: email || null, plan, status }),
      });
      const data = (await res.json().catch(() => null)) as { error?: string } | null;
      if (!res.ok) throw new Error(data?.error || "Failed");
      setEditMsg("Saved.");
      setEditMode(false);
    } catch (e) {
      setEditMsg(e instanceof Error ? e.message : "Failed");
    } finally {
      setEditBusy(false);
    }
  }

  async function onChangePassword(e: React.FormEvent) {
    e.preventDefault();
    setPwMsg(null);
    if (newPassword.length < 6) {
      setPwMsg("Password must be at least 6 characters.");
      return;
    }
    setPwBusy(true);
    try {
      const res = await fetch("/api/admin/users/password", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ userId, newPassword }),
      });
      const data = (await res.json().catch(() => null)) as { error?: string } | null;
      if (!res.ok) throw new Error(data?.error || "Failed");
      setPwMsg("Password updated.");
      setNewPassword("");
      setPasswordMode(false);
    } catch (e) {
      setPwMsg(e instanceof Error ? e.message : "Failed");
    } finally {
      setPwBusy(false);
    }
  }

  useEffect(() => {
    if (historyMode && !historyLoading) {
      setHistoryLoading(true);
      const params = new URLSearchParams({ userId: String(userId) });
      if (historyIp) params.set("ip", historyIp);
      fetch(`/api/admin/users/login-history?${params}`)
        .then((r) => r.json())
        .then((d: { history?: LoginEntry[] }) => setHistory(d.history || []))
        .finally(() => setHistoryLoading(false));
    }
  }, [historyMode, userId]);

  function loadHistoryWithIp() {
    setHistoryLoading(true);
    const params = new URLSearchParams({ userId: String(userId) });
    if (historyIp) params.set("ip", historyIp);
    fetch(`/api/admin/users/login-history?${params}`)
      .then((r) => r.json())
      .then((d: { history?: LoginEntry[] }) => setHistory(d.history || []))
      .finally(() => setHistoryLoading(false));
  }

  return (
    <div className="space-y-4">
      <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-5">
        <div className="text-xs font-medium text-white/70 mb-3">Actions</div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setEditMode(!editMode)}
            className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-white/70 hover:bg-white/10 hover:text-white"
          >
            {editMode ? "Cancel edit" : "Edit user"}
          </button>
          <button
            type="button"
            onClick={() => setPasswordMode(!passwordMode)}
            className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-white/70 hover:bg-white/10 hover:text-white"
          >
            {passwordMode ? "Cancel" : "Change password"}
          </button>
          <button
            type="button"
            onClick={() => setHistoryMode(!historyMode)}
            className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-white/70 hover:bg-white/10 hover:text-white"
          >
            {historyMode ? "Hide" : "Sign in history"}
          </button>
        </div>
      </div>

      {editMode && (
        <form className="rounded-3xl border border-white/10 bg-white/[0.04] p-5" onSubmit={onSaveEdit}>
          <div className="text-sm font-semibold text-white/85 mb-4">Edit user</div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <label className="block">
              <div className="text-xs font-medium text-white/75 mb-1">Username</div>
              <input value={name} onChange={(e) => setName(e.target.value)} className="w-full rounded-2xl border border-white/10 bg-black/30 px-4 py-2 text-sm text-white outline-none focus:border-white/25" />
            </label>
            <label className="block">
              <div className="text-xs font-medium text-white/75 mb-1">Email</div>
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full rounded-2xl border border-white/10 bg-black/30 px-4 py-2 text-sm text-white outline-none focus:border-white/25" />
            </label>
            <label className="block">
              <div className="text-xs font-medium text-white/75 mb-1">Plan</div>
              <select value={plan} onChange={(e) => setPlan(e.target.value)} className="w-full rounded-2xl border border-white/10 bg-black/30 px-4 py-2 text-sm text-white outline-none focus:border-white/25">
                <option value="free">free</option>
                <option value="starter">starter</option>
                <option value="pro">pro</option>
              </select>
            </label>
            <label className="block">
              <div className="text-xs font-medium text-white/75 mb-1">Status</div>
              <select value={status} onChange={(e) => setStatus(e.target.value)} className="w-full rounded-2xl border border-white/10 bg-black/30 px-4 py-2 text-sm text-white outline-none focus:border-white/25">
                <option value="active">active</option>
                <option value="unpaid">unpaid</option>
                <option value="blocked">blocked (suspended)</option>
              </select>
            </label>
          </div>
          {editMsg && <div className="mt-3 text-xs text-emerald-400">{editMsg}</div>}
          <button type="submit" disabled={editBusy} className="mt-4 rounded-2xl bg-white px-4 py-2 text-sm font-semibold text-black hover:bg-white/95 disabled:opacity-70">
            {editBusy ? "Saving..." : "Save"}
          </button>
        </form>
      )}

      {passwordMode && (
        <form className="rounded-3xl border border-white/10 bg-white/[0.04] p-5" onSubmit={onChangePassword}>
          <div className="text-sm font-semibold text-white/85 mb-4">Change password</div>
          <label className="block">
            <div className="text-xs font-medium text-white/75 mb-1">New password</div>
            <input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} minLength={6} className="w-full max-w-xs rounded-2xl border border-white/10 bg-black/30 px-4 py-2 text-sm text-white outline-none focus:border-white/25" />
          </label>
          {pwMsg && <div className="mt-3 text-xs text-emerald-400">{pwMsg}</div>}
          <button type="submit" disabled={pwBusy} className="mt-4 rounded-2xl bg-white px-4 py-2 text-sm font-semibold text-black hover:bg-white/95 disabled:opacity-70">
            {pwBusy ? "Updating..." : "Update password"}
          </button>
        </form>
      )}

      {historyMode && (
        <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-5">
          <div className="text-sm font-semibold text-white/85 mb-4">Sign in history</div>
          <div className="flex gap-2 mb-4">
            <input
              type="text"
              placeholder="Filter by IP"
              value={historyIp}
              onChange={(e) => setHistoryIp(e.target.value)}
              className="rounded-2xl border border-white/10 bg-black/30 px-4 py-2 text-sm text-white placeholder:text-white/40 outline-none focus:border-white/25 w-40"
            />
            <button type="button" onClick={loadHistoryWithIp} className="rounded-2xl border border-white/10 bg-white/5 px-4 py-2 text-xs text-white/70 hover:bg-white/10">
              Search
            </button>
          </div>
          {historyLoading ? (
            <div className="text-xs text-white/50">Loading...</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-[500px] w-full text-xs">
                <thead>
                  <tr className="text-left text-white/50">
                    <th className="px-2 py-1">Date / Time</th>
                    <th className="px-2 py-1">IP</th>
                    <th className="px-2 py-1">Location</th>
                  </tr>
                </thead>
                <tbody>
                  {history.length === 0 ? (
                    <tr>
                      <td colSpan={3} className="px-2 py-4 text-white/50">
                        No sign-in history.
                      </td>
                    </tr>
                  ) : (
                    history.map((h) => (
                      <tr key={h.id} className="text-white/70 border-t border-white/5">
                        <td className="px-2 py-2">{h.createdAt.slice(0, 19).replace("T", " ")}</td>
                        <td className="px-2 py-2 font-mono">{h.ip ?? "—"}</td>
                        <td className="px-2 py-2">{h.location ?? "—"}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}