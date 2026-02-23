"use client";

import { useEffect, useState, useRef } from "react";
import Link from "next/link";
import { useAdminTheme } from "../AdminThemeContext";

type UserRow = {
  id: number;
  name: string | null;
  email: string | null;
  plan: string;
  status: string;
  createdAt: string;
  lastLoginAt: string | null;
  creditsCents: number;
  activeDeployments: number;
};

const STATUS_OPTIONS = ["active", "unpaid", "blocked"] as const;
const PLAN_OPTIONS = ["free", "starter", "pro"] as const;

function SortIcon({ active, direction }: { active: boolean; direction: "asc" | "desc" }) {
  return (
    <svg className="h-3.5 w-3.5 text-current" viewBox="0 0 24 24" fill="currentColor">
      <path className={active && direction === "asc" ? "opacity-100" : "opacity-40"} d="M12 4l4 4H8l4-4z" />
      <path className={active && direction === "desc" ? "opacity-100" : "opacity-40"} d="M12 20l-4-4h8l-4 4z" />
    </svg>
  );
}

function SortableHeader({
  label,
  sortKey,
  currentSort,
  currentOrder,
  onSort,
}: {
  label: string;
  sortKey: string;
  currentSort: string;
  currentOrder: "asc" | "desc";
  onSort: (key: string) => void;
}) {
  const isActive = currentSort === sortKey;
  return (
    <th
      className="cursor-pointer select-none px-3 py-2.5 hover:opacity-80"
      onClick={() => onSort(sortKey)}
    >
      <span className="inline-flex items-center gap-1">
        {label}
        <SortIcon active={isActive} direction={currentOrder} />
      </span>
    </th>
  );
}

function FilterDropdown<T extends string>({
  label,
  options,
  selected,
  counts,
  onChange,
  darkMode,
  variant = "default",
}: {
  label: string;
  options: readonly T[];
  selected: Set<T>;
  counts?: Record<T, number>;
  onChange: (value: T) => void;
  darkMode: boolean;
  variant?: "default" | "header";
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    if (open) document.addEventListener("click", handleClick);
    return () => document.removeEventListener("click", handleClick);
  }, [open]);

  const btnClass =
    variant === "header"
      ? darkMode
        ? "inline-flex items-center gap-1 rounded border border-transparent px-1 py-0.5 text-[11px] font-medium text-white/90 hover:border-white/15 hover:bg-white/5"
        : "inline-flex items-center gap-1 rounded border border-transparent px-1 py-0.5 text-[11px] font-medium text-[#333] hover:border-[#ddd] hover:bg-gray-100"
      : darkMode
        ? "rounded border border-white/15 bg-[#222327] px-3 py-2 text-xs text-white/90 hover:bg-[#333]"
        : "rounded border border-[#ddd] bg-[#f5f5f5] px-3 py-2 text-xs text-[#333] hover:bg-[#eee]";

  return (
    <div className="relative" ref={ref}>
      <button type="button" onClick={() => setOpen((o) => !o)} className={btnClass}>
        {label} ({selected.size})
        <svg className="ml-1 inline h-3 w-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>
      {open && (
        <div
          className={`absolute left-0 top-full z-20 mt-1 min-w-[140px] rounded border py-1 shadow-lg ${
            darkMode ? "border-white/10 bg-[#222327]" : "border-[#ddd] bg-white"
          }`}
        >
          {options.map((opt) => {
            const isChecked = selected.has(opt);
            return (
              <button
                key={opt}
                type="button"
                onClick={() => onChange(opt)}
                className={`flex w-full items-center justify-between px-3 py-2 text-left text-xs hover:bg-white/5 ${
                  darkMode ? "text-white/90" : "text-[#333]"
                }`}
              >
                <span className="capitalize">{opt}</span>
                <span className="flex items-center gap-2">
                  {counts?.[opt] != null && (
                    <span className={darkMode ? "text-white/50" : "text-gray-500"}>
                      ({counts[opt]})
                    </span>
                  )}
                  {isChecked ? (
                    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                  ) : null}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

function ActionsDropdown({
  user,
  basePath,
  onRefresh,
  darkMode,
}: {
  user: UserRow;
  basePath: string;
  onRefresh: () => void;
  darkMode: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [pwValue, setPwValue] = useState("");
  const [pwBusy, setPwBusy] = useState(false);
  const [pwMsg, setPwMsg] = useState<string | null>(null);
  const [history, setHistory] = useState<{ ip: string | null; createdAt: string }[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    if (open) document.addEventListener("click", handleClick);
    return () => document.removeEventListener("click", handleClick);
  }, [open]);

  const btnClass = "admin-btn px-2.5 py-1.5 text-xs";

  async function setPassword(e: React.FormEvent) {
    e.preventDefault();
    setPwMsg(null);
    if (pwValue.length < 6) {
      setPwMsg("Min 6 characters");
      return;
    }
    setPwBusy(true);
    try {
      const r = await fetch("/api/admin/users/password", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ userId: user.id, newPassword: pwValue }),
      });
      const d = (await r.json().catch(() => null)) as { error?: string } | null;
      if (!r.ok) throw new Error(d?.error || "Failed");
      setPwMsg("Password updated.");
      setPwValue("");
      setShowPassword(false);
    } catch (err) {
      setPwMsg(err instanceof Error ? err.message : "Failed");
    } finally {
      setPwBusy(false);
    }
  }

  async function loadHistory() {
    setHistoryLoading(true);
    try {
      const r = await fetch(`/api/admin/users/login-history?userId=${user.id}`);
      const d = (await r.json()) as { history?: { ip: string | null; createdAt: string }[] };
      setHistory(d.history || []);
    } finally {
      setHistoryLoading(false);
    }
  }

  function openHistory() {
    setShowHistory(true);
    loadHistory();
  }

  async function suspendUser() {
    try {
      const r = await fetch("/api/admin/users/status", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ userId: user.id, status: "blocked" }),
      });
      if (!r.ok) throw new Error("Failed");
      onRefresh();
      setOpen(false);
    } catch {
      // ignore
    }
  }

  const menuClass = darkMode
    ? "absolute right-0 top-full z-20 mt-1 min-w-[180px] rounded border border-white/10 bg-[#222327] py-1 shadow-lg"
    : "absolute right-0 top-full z-20 mt-1 min-w-[180px] rounded border border-[#ddd] bg-white py-1 shadow-lg";

  const itemClass = darkMode
    ? "block w-full px-3 py-2 text-left text-xs text-white/90 hover:bg-white/5"
    : "block w-full px-3 py-2 text-left text-xs text-[#333] hover:bg-gray-100";

  return (
    <div className="relative" ref={ref}>
      <button type="button" onClick={() => setOpen((o) => !o)} className={btnClass}>
        Actions
        <svg className="ml-1 inline h-3 w-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>
      {open && (
        <div className={menuClass}>
          <Link href={`/${basePath}/users/${user.id}`} className={itemClass} onClick={() => setOpen(false)}>
            Edit user
          </Link>
          <button type="button" className={itemClass} onClick={() => { setShowPassword(true); setOpen(false); }}>
            Set password
          </button>
          <button type="button" className={itemClass} onClick={() => { openHistory(); setOpen(false); }}>
            Sign-in history
          </button>
          {user.status !== "blocked" && (
            <button
              type="button"
              className={`${itemClass} text-red-500`}
              onClick={() => { suspendUser(); setOpen(false); }}
            >
              Suspend user
            </button>
          )}
        </div>
      )}

      {showPassword && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className={`rounded-lg p-4 shadow-xl ${darkMode ? "bg-[#222327]" : "bg-white"}`}>
            <div className="mb-3 text-sm font-semibold">Set password</div>
            <form onSubmit={setPassword}>
              <input
                type="password"
                value={pwValue}
                onChange={(e) => setPwValue(e.target.value)}
                placeholder="New password (min 6)"
                minLength={6}
                className={`mb-3 w-full rounded border px-3 py-2 text-sm ${darkMode ? "border-white/15 bg-[#1b1c20] text-white" : "border-[#ddd] bg-white text-[#333]"}`}
              />
              {pwMsg && <div className="mb-2 text-xs text-emerald-500">{pwMsg}</div>}
              <div className="flex gap-2">
                <button type="submit" disabled={pwBusy} className="admin-btn-primary">
                  Save
                </button>
                <button type="button" onClick={() => setShowPassword(false)} className="admin-btn">
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showHistory && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className={`max-h-[80vh] w-full max-w-md overflow-auto rounded-lg p-4 shadow-xl ${darkMode ? "bg-[#222327]" : "bg-white"}`}>
            <div className="mb-3 flex items-center justify-between">
              <div className="text-sm font-semibold">Sign-in history</div>
              <button type="button" onClick={() => setShowHistory(false)} className="text-xs underline">
                Close
              </button>
            </div>
            {historyLoading ? (
              <div className="text-xs">Loading...</div>
            ) : (
              <div className="space-y-2 text-xs">
                {history.length === 0 ? (
                  <div>No sign-in history.</div>
                ) : (
                  history.map((h, i) => (
                    <div key={i} className="flex justify-between rounded border border-white/10 p-2">
                      <span className="font-mono">{h.ip ?? "—"}</span>
                      <span>{h.createdAt.slice(0, 19).replace("T", " ")}</span>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export function UsersClient({ basePath = "admin" }: { basePath?: string }) {
  const darkMode = useAdminTheme();
  const [users, setUsers] = useState<UserRow[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [addEmail, setAddEmail] = useState("");
  const [addName, setAddName] = useState("");
  const [addPassword, setAddPassword] = useState("");
  const [addPlan, setAddPlan] = useState("free");
  const [addError, setAddError] = useState<string | null>(null);
  const [addSuccess, setAddSuccess] = useState(false);
  const [addBusy, setAddBusy] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [sort, setSort] = useState("createdAt");
  const [order, setOrder] = useState<"asc" | "desc">("desc");
  const [statusFilter, setStatusFilter] = useState<Set<string>>(new Set(STATUS_OPTIONS));
  const [planFilter, setPlanFilter] = useState<Set<string>>(new Set(PLAN_OPTIONS));
  const [statusCounts, setStatusCounts] = useState<Record<string, number>>({});
  const [planCounts, setPlanCounts] = useState<Record<string, number>>({});

  function buildParams() {
    const params = new URLSearchParams();
    if (search) params.set("q", search);
    params.set("limit", "500");
    params.set("sort", sort);
    params.set("order", order);
    if (statusFilter.size > 0 && statusFilter.size < STATUS_OPTIONS.length) {
      params.set("status", [...statusFilter].join(","));
    }
    if (planFilter.size > 0 && planFilter.size < PLAN_OPTIONS.length) {
      params.set("plan", [...planFilter].join(","));
    }
    return params;
  }

  function fetchUsers() {
    setLoading(true);
    setFetchError(null);
    fetch(`/api/admin/users?${buildParams()}`)
      .then(async (r) => {
        const d = (await r.json()) as { users?: UserRow[]; error?: string; statusCounts?: Record<string, number>; planCounts?: Record<string, number> };
        if (!r.ok) throw new Error(d.error || `HTTP ${r.status}`);
        const newUsers = d.users || [];
        setUsers(newUsers);
        setStatusCounts(d.statusCounts ?? {});
        setPlanCounts(d.planCounts ?? {});
        setSelectedIds((prev) => {
          const valid = new Set(newUsers.map((u) => u.id));
          return new Set([...prev].filter((id) => valid.has(id)));
        });
      })
      .catch((e) => {
        setFetchError(e instanceof Error ? e.message : "Failed to load users");
        setUsers([]);
      })
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    const t = setTimeout(() => fetchUsers(), search ? 300 : 0);
    return () => clearTimeout(t);
  }, [search, sort, order, statusFilter, planFilter]);

  function handleSort(key: string) {
    setSort(key);
    setOrder((o) => (sort === key && o === "desc" ? "asc" : "desc"));
  }

  function toggleStatus(s: string) {
    setStatusFilter((prev) => {
      const next = new Set(prev);
      if (next.has(s)) next.delete(s);
      else next.add(s);
      return next.size > 0 ? next : new Set(STATUS_OPTIONS);
    });
  }

  function togglePlan(p: string) {
    setPlanFilter((prev) => {
      const next = new Set(prev);
      if (next.has(p)) next.delete(p);
      else next.add(p);
      return next.size > 0 ? next : new Set(PLAN_OPTIONS);
    });
  }

  function onAddUser(e: React.FormEvent) {
    e.preventDefault();
    setAddError(null);
    setAddSuccess(false);
    setAddBusy(true);
    fetch("/api/admin/users/create", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        email: addEmail,
        name: addName || undefined,
        password: addPassword,
        plan: addPlan,
      }),
    })
      .then((r) => r.json())
      .then((d: { error?: string }) => {
        if (d.error) throw new Error(d.error);
        setAddSuccess(true);
        setAddEmail("");
        setAddName("");
        setAddPassword("");
        setShowAdd(false);
        fetchUsers();
      })
      .catch((e) => setAddError(e instanceof Error ? e.message : "Failed"))
      .finally(() => setAddBusy(false));
  }

  const allSelected = users.length > 0 && selectedIds.size === users.length;
  const someSelected = selectedIds.size > 0;
  const [bulkBusy, setBulkBusy] = useState(false);

  async function bulkSetStatus(status: "active" | "blocked") {
    if (!someSelected || bulkBusy) return;
    setBulkBusy(true);
    try {
      const r = await fetch("/api/admin/users/bulk-status", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ userIds: [...selectedIds], status }),
      });
      if (!r.ok) throw new Error("Failed");
      fetchUsers();
      setSelectedIds(new Set());
    } catch {
      // ignore
    } finally {
      setBulkBusy(false);
    }
  }

  function toggleSelectAll() {
    if (allSelected) setSelectedIds(new Set());
    else setSelectedIds(new Set(users.map((u) => u.id)));
  }

  function toggleSelect(id: number) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function exportCsv() {
    const toExport = someSelected ? users.filter((u) => selectedIds.has(u.id)) : users;
    const headers = ["ID", "Name", "Email", "Plan", "Status", "Credits", "Active Deployments", "Created", "Last auth"];
    const rows = toExport.map((u) => [
      u.id,
      u.name ?? "",
      u.email ?? "",
      u.plan,
      u.status,
      (u.creditsCents / 100).toFixed(2),
      u.activeDeployments,
      u.createdAt.slice(0, 10),
      u.lastLoginAt ? u.lastLoginAt.slice(0, 19).replace("T", " ") : "",
    ]);
    const csv = [headers.join(","), ...rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `users-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  const tableHeaderClass = "text-left px-3 py-2.5";

  const rowBaseClass = darkMode ? "text-white/85" : "text-[#333]";
  const rowClass = (selected: boolean) =>
    selected
      ? `${rowBaseClass} admin-table-row-selected`
      : darkMode
        ? `${rowBaseClass} bg-[#222327] hover:bg-[#28292e]`
        : `${rowBaseClass} bg-white hover:bg-gray-50`;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          {someSelected && (
            <>
              <span className={`text-xs ${darkMode ? "text-white/70" : "text-gray-600"}`}>
                {selectedIds.size} selected
              </span>
              <button
                type="button"
                onClick={() => bulkSetStatus("active")}
                disabled={bulkBusy}
                className="admin-btn"
              >
                {bulkBusy ? "..." : "Activate all"}
              </button>
              <button
                type="button"
                onClick={() => bulkSetStatus("blocked")}
                disabled={bulkBusy}
                className="admin-btn admin-btn-danger"
              >
                {bulkBusy ? "..." : "Suspend all"}
              </button>
            </>
          )}
          <button type="button" onClick={() => setShowAdd(true)} className="admin-btn">
            Add user
          </button>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={exportCsv}
            className="export-link text-sm font-medium hover:underline"
          >
            Export
          </button>
          <div
            className={`flex items-center overflow-hidden rounded border ${
              darkMode ? "border-white/15 bg-[#222327]" : "border-[#ddd] bg-white"
            }`}
          >
            <input
              type="text"
              placeholder="Search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className={`w-40 border-0 bg-transparent py-2 pl-3 pr-2 text-xs outline-none placeholder:text-gray-400 focus:ring-0 ${
                darkMode ? "text-white placeholder:text-white/45" : "text-[#333]"
              }`}
            />
            <span className={`flex items-center px-2.5 ${darkMode ? "text-white/45" : "text-gray-500"}`}>
              <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </span>
          </div>
        </div>
      </div>

      {fetchError && (
        <div className="rounded border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs text-red-200">
          {fetchError}
          {fetchError.includes("Unauthorized") && (
            <span className="ml-2">
              <a href={`/${basePath}/login`} className="underline">Log in to admin</a>
            </span>
          )}
        </div>
      )}

      {showAdd && (
        <div className="admin-card p-4">
          <div className="mb-4 text-sm font-semibold">Add user</div>
          <form className="space-y-3" onSubmit={onAddUser}>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <label className="block">
                <div className="mb-1 text-xs font-medium">Email *</div>
                <input value={addEmail} onChange={(e) => setAddEmail(e.target.value)} type="email" required className="admin-input" />
              </label>
              <label className="block">
                <div className="mb-1 text-xs font-medium">Name</div>
                <input value={addName} onChange={(e) => setAddName(e.target.value)} className="admin-input" />
              </label>
              <label className="block">
                <div className="mb-1 text-xs font-medium">Password *</div>
                <input value={addPassword} onChange={(e) => setAddPassword(e.target.value)} type="password" required minLength={6} className="admin-input" />
              </label>
              <label className="block">
                <div className="mb-1 text-xs font-medium">Plan</div>
                <select value={addPlan} onChange={(e) => setAddPlan(e.target.value)} className="admin-input">
                  <option value="free">free</option>
                  <option value="starter">starter</option>
                  <option value="pro">pro</option>
                </select>
              </label>
            </div>
            {addError && <div className="text-xs text-red-400">{addError}</div>}
            {addSuccess && <div className="text-xs text-emerald-400">User created.</div>}
            <div className="flex gap-2">
              <button type="submit" disabled={addBusy} className="admin-btn-primary">
                {addBusy ? "Creating..." : "Create"}
              </button>
              <button type="button" onClick={() => setShowAdd(false)} className="admin-btn">
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="admin-table-wrap">
        <div className="overflow-x-auto">
          <table className="min-w-[1000px] w-full border-separate border-spacing-0">
            <thead>
              <tr className={tableHeaderClass}>
                <th className="w-10 px-3 py-2.5">
                  <input type="checkbox" checked={allSelected} onChange={toggleSelectAll} className="rounded border-white/30 bg-transparent" />
                </th>
                <th className="px-3 py-2.5">ID</th>
                <th className="px-3 py-2.5">Name</th>
                <th className="px-3 py-2.5">Email</th>
                <th className="px-3 py-2.5">
                  <FilterDropdown
                    label="Plan"
                    options={PLAN_OPTIONS}
                    selected={planFilter as Set<string>}
                    counts={planCounts}
                    onChange={togglePlan}
                    darkMode={darkMode}
                    variant="header"
                  />
                </th>
                <th className="px-3 py-2.5">
                  <FilterDropdown
                    label="Status"
                    options={STATUS_OPTIONS}
                    selected={statusFilter as Set<string>}
                    counts={statusCounts}
                    onChange={toggleStatus}
                    darkMode={darkMode}
                    variant="header"
                  />
                </th>
                <SortableHeader label="Credits" sortKey="creditsCents" currentSort={sort} currentOrder={order} onSort={handleSort} />
                <th className="px-3 py-2.5">Active Deployments</th>
                <SortableHeader label="Created" sortKey="createdAt" currentSort={sort} currentOrder={order} onSort={handleSort} />
                <SortableHeader label="Last auth" sortKey="lastLoginAt" currentSort={sort} currentOrder={order} onSort={handleSort} />
                <th className="px-3 py-2.5">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={11} className="px-3 py-6 text-center text-xs admin-text-muted">
                    Loading...
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={11} className="px-3 py-6 text-center text-xs admin-text-muted">
                    No users found.
                  </td>
                </tr>
              ) : (
                users.map((u) => (
                  <tr key={u.id} className={rowClass(selectedIds.has(u.id))}>
                    <td className="w-10 px-3 py-2">
                      <input type="checkbox" checked={selectedIds.has(u.id)} onChange={() => toggleSelect(u.id)} className="rounded border-white/30 bg-transparent" />
                    </td>
                    <td className="px-3 py-2 text-xs font-mono">{u.id}</td>
                    <td className="px-3 py-2 text-xs">{u.name ?? "—"}</td>
                    <td className="px-3 py-2 text-xs">
                      <Link href={`/${basePath}/users/${u.id}`} className={darkMode ? "text-white/85 hover:text-white" : "text-blue-600 hover:underline"}>
                        {u.email ?? "—"}
                      </Link>
                    </td>
                    <td className="px-3 py-2 text-xs">{u.plan}</td>
                    <td className="px-3 py-2 text-xs">{u.status}</td>
                    <td className="px-3 py-2 text-xs">${(u.creditsCents / 100).toFixed(2)}</td>
                    <td className="px-3 py-2 text-xs">{u.activeDeployments}</td>
                    <td className="px-3 py-2 text-xs">{u.createdAt.slice(0, 10)}</td>
                    <td className="px-3 py-2 text-xs">{u.lastLoginAt ? u.lastLoginAt.slice(0, 19).replace("T", " ") : "—"}</td>
                    <td className="px-3 py-2 text-xs">
                      <ActionsDropdown user={u} basePath={basePath} onRefresh={fetchUsers} darkMode={darkMode} />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
