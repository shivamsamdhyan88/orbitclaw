"use client";

import { useState, useEffect, useRef } from "react";

function BellIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
      <path
        d="M12 22a2.2 2.2 0 0 0 2.2-2.2H9.8A2.2 2.2 0 0 0 12 22Z"
        fill="currentColor"
        opacity="0.9"
      />
      <path
        d="M18 16.8H6c.8-1 1.2-2.1 1.2-3.4V10a4.8 4.8 0 0 1 9.6 0v3.4c0 1.3.4 2.4 1.2 3.4Z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
    </svg>
  );
}

type NotificationItem = {
  id: string;
  title: string;
  body: string | null;
  createdAt: string;
  read: boolean;
};

export function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const popupRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch("/api/app/notifications")
      .then((r) => r.ok ? r.json() : [])
      .then((data: { notifications?: NotificationItem[]; unreadCount?: number }) => {
        setNotifications(data.notifications ?? []);
        setUnreadCount(data.unreadCount ?? 0);
      })
      .catch(() => {});
  }, [open]);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (popupRef.current && !popupRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    if (open) {
      document.addEventListener("click", handleClickOutside);
      return () => document.removeEventListener("click", handleClickOutside);
    }
  }, [open]);

  async function markRead(id: string) {
    await fetch(`/api/app/notifications/${id}/read`, { method: "POST" });
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    );
    setUnreadCount((c) => Math.max(0, c - 1));
  }

  return (
    <div className="relative" ref={popupRef}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="relative grid h-10 w-10 place-items-center rounded-xl bg-white/[0.04] text-white/70 hover:bg-white/[0.08] hover:text-white transition"
        aria-label="Notifications"
      >
        <BellIcon className="h-5 w-5" />
        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-semibold text-white">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-full z-50 mt-2 w-80 rounded-2xl bg-[#141b23] shadow-2xl shadow-black/40">
          <div className="border-b border-white/5 px-4 py-3">
            <div className="text-sm font-semibold text-white/90">Notifications</div>
          </div>
          <div className="max-h-72 overflow-y-auto">
            {notifications.length === 0 ? (
              <div className="px-4 py-6 text-center text-sm text-white/50">
                No notifications
              </div>
            ) : (
              notifications.map((n) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => markRead(n.id)}
                  className={`w-full px-4 py-3 text-left transition hover:bg-white/5 ${
                    n.read ? "opacity-70" : ""
                  }`}
                >
                  <div className="text-sm font-medium text-white/90">{n.title}</div>
                  {n.body && (
                    <div className="mt-1 line-clamp-2 text-xs text-white/55">
                      {n.body}
                    </div>
                  )}
                  <div className="mt-1 text-[10px] text-white/40">
                    {new Date(n.createdAt).toLocaleDateString()}
                  </div>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
