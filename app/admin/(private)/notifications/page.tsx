"use client";

import { useEffect, useState } from "react";

type Notif = { id: string; title: string; body: string | null; createdAt: string };

export default function AdminNotificationsPage() {
  const [notifications, setNotifications] = useState<Notif[]>([]);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/admin/notifications")
      .then((r) => r.json())
      .then((d: { notifications?: Notif[] }) => setNotifications(d.notifications ?? []))
      .catch(() => {});
  }, []);

  async function create() {
    if (!title.trim()) return;
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch("/api/admin/notifications", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ title: title.trim(), body: body.trim() || null }),
      });
      if (!res.ok) throw new Error("Failed");
      const { notification } = await res.json();
      setNotifications((prev) => [notification, ...prev]);
      setTitle("");
      setBody("");
      setMsg("Notification created. Users will see it in their bell.");
    } catch {
      setMsg("Failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="admin-card p-6">
        <div className="text-sm font-semibold">Notifications</div>
        <div className="mt-1 text-xs text-white/55">
          Create broadcast notifications. Users see them when they click the bell.
        </div>
      </div>

      <div className="admin-card p-6">
        <div className="text-sm font-semibold mb-4">Create notification</div>
        <div className="space-y-3">
          <label className="block">
            <span className="text-xs text-white/75">Title</span>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Update available"
              className="admin-input mt-1"
            />
          </label>
          <label className="block">
            <span className="text-xs text-white/75">Body (optional)</span>
            <textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              rows={3}
              placeholder="We've added new features..."
              className="admin-input mt-1"
            />
          </label>
          <button
            type="button"
            onClick={create}
            disabled={busy || !title.trim()}
            className="admin-btn-primary"
          >
            {busy ? "Creating..." : "Create"}
          </button>
        </div>
      </div>

      {msg && (
        <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-100">
          {msg}
        </div>
      )}

      <div className="admin-card p-6">
        <div className="text-sm font-semibold mb-4">Recent</div>
        <div className="space-y-3">
          {notifications.length === 0 ? (
            <div className="text-xs text-white/50">No notifications yet.</div>
          ) : (
            notifications.map((n) => (
              <div
                key={n.id}
                className="admin-card p-4"
              >
                <div className="text-sm font-medium text-white/85">{n.title}</div>
                {n.body && (
                  <div className="mt-1 text-xs text-white/55">{n.body}</div>
                )}
                <div className="mt-2 text-[11px] text-white/40">
                  {new Date(n.createdAt).toLocaleString()}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
