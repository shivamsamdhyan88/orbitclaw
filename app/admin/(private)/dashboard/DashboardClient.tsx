"use client";

import { useEffect, useState } from "react";

type Stats = {
  totalUsers: number;
  signupsToday: number;
  activeDeployments: number;
  runningContainers: number;
  totalTokensUsed: number;
  totalCreditsSoldCents: number;
  activeSubscriptions: number;
  mrrCents: number;
};

function Card({
  label,
  value,
  hint,
  icon,
}: {
  label: string;
  value: string | number;
  hint?: string;
  icon: React.ReactNode;
}) {
  return (
    <div className="admin-card p-4">
      <div className="flex items-center gap-2">
        <div className="text-white/55">{icon}</div>
        <div className="text-[11px] font-medium text-white/55">{label}</div>
      </div>
      <div className="mt-2 text-xl font-semibold text-white/90">{value}</div>
      {hint ? <div className="mt-1 text-[11px] text-white/45">{hint}</div> : null}
    </div>
  );
}

const Icons = {
  users: (
    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
    </svg>
  ),
  calendar: (
    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
    </svg>
  ),
  rocket: (
    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
    </svg>
  ),
  container: (
    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
    </svg>
  ),
  tokens: (
    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
    </svg>
  ),
  dollar: (
    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  ),
  chart: (
    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
    </svg>
  ),
  refresh: (
    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
    </svg>
  ),
};

function formatTokens(n: number) {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return n.toLocaleString();
}

export function DashboardClient() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  async function fetchStats() {
    setRefreshing(true);
    try {
      const res = await fetch(`/api/admin/dashboard/stats?t=${Date.now()}`, {
        cache: "no-store",
        headers: { "Cache-Control": "no-cache, no-store, must-revalidate" },
      });
      if (!res.ok) throw new Error("Failed to load");
      const data = (await res.json()) as Stats;
      setStats(data);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error loading stats");
    } finally {
      setRefreshing(false);
    }
  }

  useEffect(() => {
    fetchStats();
    const interval = setInterval(fetchStats, 30_000); // refresh every 30s
    return () => clearInterval(interval);
  }, []);

  if (error) {
    return (
      <div className="rounded border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs text-red-200">
        {error}
        <button
          type="button"
          onClick={fetchStats}
          className="ml-2 underline hover:no-underline"
        >
          Retry
        </button>
      </div>
    );
  }

  if (!stats) {
    return (
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
        {[...Array(8)].map((_, i) => (
          <div
            key={i}
            className="admin-card p-4 animate-pulse"
          >
            <div className="h-3 w-20 rounded bg-white/20" />
            <div className="mt-2 h-7 w-16 rounded bg-white/20" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex justify-start">
        <button
          type="button"
          onClick={fetchStats}
          disabled={refreshing}
          className="admin-btn flex items-center gap-2"
        >
          {Icons.refresh}
          {refreshing ? "Refreshing..." : "Refresh"}
        </button>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <Card label="Total Users" value={stats.totalUsers.toLocaleString()} icon={Icons.users} />
        <Card label="Signups Today" value={stats.signupsToday} icon={Icons.calendar} />
        <Card
          label="Active Subscriptions"
          value={stats.activeSubscriptions}
          hint="paid + trial"
          icon={Icons.chart}
        />
        <Card
          label="MRR"
          value={`$${(stats.mrrCents / 100).toFixed(0)}`}
          hint="Monthly recurring revenue"
          icon={Icons.dollar}
        />
        <Card
          label="Active Deployments"
          value={stats.activeDeployments}
          hint="Bots with status running"
          icon={Icons.rocket}
        />
        <Card
          label="Running Containers"
          value={stats.runningContainers}
          hint="Docker containers"
          icon={Icons.container}
        />
        <Card
          label="Total Tokens Used"
          value={formatTokens(stats.totalTokensUsed)}
          hint="All users"
          icon={Icons.tokens}
        />
        <Card
          label="Total Credits Sold"
          value={`$${(stats.totalCreditsSoldCents / 100).toFixed(2)}`}
          hint="Paid invoices"
          icon={Icons.dollar}
        />
      </div>
    </div>
  );
}
