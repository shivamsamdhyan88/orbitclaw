"use client";

import { useState, useRef, useEffect } from "react";

type PlanRow = {
  id: string;
  name: string;
  slug: string;
  priceUsd: number;
  interval: string;
  vCpu: number;
  ramGb: number;
  ssdGb: number;
  aiCreditsCents: number;
  aiCredits: number;
  freeCreditsCostUsd?: number;
  serverCostUsd?: number;
  maxAgents: number;
  features: string | null;
  active: boolean;
  sortOrder: number;
};

function ActionsDropdown({
  plan,
  onEdit,
  onDelete,
  busy,
}: {
  plan: PlanRow;
  onEdit: (p: PlanRow) => void;
  onDelete: (id: string) => void;
  busy: boolean;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    if (open) document.addEventListener("click", handleClickOutside);
    return () => document.removeEventListener("click", handleClickOutside);
  }, [open]);

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        disabled={busy}
        className="admin-btn flex items-center gap-1.5 px-2.5 py-1.5 text-[11px]"
      >
        Actions
        <svg className="h-3 w-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>
      {open && (
        <div className="absolute right-0 top-full z-10 mt-1 min-w-[120px] rounded border border-white/15 bg-[#222327] py-1 shadow-lg">
          <button
            type="button"
            onClick={() => {
              onEdit(plan);
              setOpen(false);
            }}
            className="block w-full px-3 py-2 text-left text-xs text-white/90 hover:bg-white/5"
          >
            Edit
          </button>
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              onDelete(plan.id);
            }}
            className="block w-full px-3 py-2 text-left text-xs text-red-400 hover:bg-white/5"
          >
            Delete
          </button>
        </div>
      )}
    </div>
  );
}

export function PlansClient({ initialPlans }: { initialPlans: PlanRow[] }) {
  const [plans, setPlans] = useState(initialPlans);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<PlanRow | null>(null);
  const [form, setForm] = useState({
    name: "",
    slug: "",
    priceUsd: 0,
    interval: "monthly",
    vCpu: 2,
    ramGb: 2,
    ssdGb: 20,
    aiCreditsCents: 0,
    aiCredits: 0,
    serverCostUsd: 0,
    maxAgents: 1,
    features: "",
    active: true,
  });
  const [errorType, setErrorType] = useState<"success" | "error">("success");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  function openCreate() {
    setEditing(null);
    setForm({
      name: "",
      slug: "",
      priceUsd: 0,
      interval: "monthly",
      vCpu: 2,
      ramGb: 2,
      ssdGb: 20,
      aiCreditsCents: 0,
      aiCredits: 0,
      serverCostUsd: 0,
      maxAgents: 1,
      features: "",
      active: true,
    });
    setShowForm(true);
  }

  function openEdit(p: PlanRow) {
    setEditing(p);
    const priceUsd = p.priceUsd ?? 0;
    setForm({
      name: p.name,
      slug: p.slug,
      priceUsd,
      interval: p.interval,
      vCpu: p.vCpu,
      ramGb: p.ramGb,
      ssdGb: p.ssdGb,
      aiCreditsCents: p.aiCreditsCents ?? 0,
      aiCredits: p.aiCredits ?? 0,
      serverCostUsd: p.serverCostUsd ?? 0,
      maxAgents: p.maxAgents,
      features: p.features ?? "",
      active: p.active,
    });
    setShowForm(true);
  }

  async function save() {
    setBusy(true);
    setMsg(null);
    try {
      if (editing) {
        const res = await fetch(`/api/admin/plans/${editing.id}`, {
          method: "PATCH",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(form),
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok) {
          const errMsg = (json as { error?: string }).error || res.statusText || "Failed to save";
          throw new Error(errMsg);
        }
        const { plan } = json as { plan?: PlanRow };
        if (plan) setPlans((prev) => prev.map((p) => (p.id === plan.id ? plan : p)));
      } else {
        const res = await fetch("/api/admin/plans", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(form),
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok) {
          const errMsg = (json as { error?: string }).error || res.statusText || "Failed to create";
          throw new Error(errMsg);
        }
        const { plan } = json as { plan?: PlanRow };
        if (plan) setPlans((prev) => [...prev, plan]);
      }
      setShowForm(false);
      setErrorType("success");
      setMsg("Saved.");
    } catch (e) {
      setErrorType("error");
      setMsg(e instanceof Error ? e.message : "Failed.");
    } finally {
      setBusy(false);
    }
  }

  async function remove(id: string) {
    if (!confirm("Delete this plan?")) return;
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch(`/api/admin/plans/${id}`, { method: "DELETE" });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorType("error");
        setMsg((json as { error?: string }).error || "Delete failed");
        return;
      }
      setPlans((prev) => prev.filter((p) => p.id !== id));
      setErrorType("success");
      setMsg("Deleted.");
    } catch (e) {
      setErrorType("error");
      setMsg(e instanceof Error ? e.message : "Delete failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="admin-card p-6">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-sm font-semibold text-white/85">Plans</div>
            <div className="mt-1 text-xs text-white/55">Manage subscription plans.</div>
          </div>
          <button
            type="button"
            onClick={openCreate}
            className="rounded bg-white px-4 py-2 text-sm font-semibold text-black hover:bg-white/95"
          >
            Add plan
          </button>
        </div>
      </div>

      {showForm && (
        <div className="admin-card p-6">
          <div className="text-sm font-semibold text-white/85 mb-4">
            {editing ? "Edit plan" : "New plan"}
          </div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <label className="block">
              <span className="text-xs text-white/75">Name</span>
              <input
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                className="mt-1 w-full rounded border border-white/10 bg-black/30 px-4 py-2 text-sm text-white"
              />
            </label>
            <label className="block">
              <span className="text-xs text-white/75">Slug</span>
              <input
                value={form.slug}
                onChange={(e) => setForm((f) => ({ ...f, slug: e.target.value }))}
                placeholder="starter"
                className="mt-1 w-full rounded border border-white/10 bg-black/30 px-4 py-2 text-sm text-white"
              />
            </label>
            <label className="block">
              <span className="text-xs text-white/75">Price (USD)</span>
              <input
                type="number"
                step="0.01"
                value={form.priceUsd}
                onChange={(e) => setForm((f) => ({ ...f, priceUsd: parseFloat(e.target.value) || 0 }))}
                placeholder="50"
                className="mt-1 w-full rounded border border-white/10 bg-black/30 px-4 py-2 text-sm text-white"
              />
            </label>
            <label className="block">
              <span className="text-xs text-white/75">Interval</span>
              <select
                value={form.interval}
                onChange={(e) => setForm((f) => ({ ...f, interval: e.target.value }))}
                className="mt-1 w-full rounded border border-white/10 bg-black/30 px-4 py-2 text-sm text-white"
              >
                <option value="monthly">monthly</option>
                <option value="one_time">one_time</option>
              </select>
            </label>
            <label className="block">
              <span className="text-xs text-white/75">vCPU</span>
              <input
                type="number"
                value={form.vCpu}
                onChange={(e) => setForm((f) => ({ ...f, vCpu: parseInt(e.target.value, 10) || 0 }))}
                className="mt-1 w-full rounded border border-white/10 bg-black/30 px-4 py-2 text-sm text-white"
              />
            </label>
            <label className="block">
              <span className="text-xs text-white/75">RAM (GB)</span>
              <input
                type="number"
                value={form.ramGb}
                onChange={(e) => setForm((f) => ({ ...f, ramGb: parseInt(e.target.value, 10) || 0 }))}
                className="mt-1 w-full rounded border border-white/10 bg-black/30 px-4 py-2 text-sm text-white"
              />
            </label>
            <label className="block">
              <span className="text-xs text-white/75">SSD (GB)</span>
              <input
                type="number"
                value={form.ssdGb}
                onChange={(e) => setForm((f) => ({ ...f, ssdGb: parseInt(e.target.value, 10) || 0 }))}
                className="mt-1 w-full rounded border border-white/10 bg-black/30 px-4 py-2 text-sm text-white"
              />
            </label>
            <label className="block">
              <span className="text-xs text-white/75">AI credits (USD worth, e.g. 15 = $15 = 15000 credits)</span>
              <input
                type="number"
                step="0.01"
                value={form.aiCredits ? form.aiCredits / 1000 : ""}
                onChange={(e) => {
                  const usd = parseFloat(e.target.value) || 0;
                  setForm((f) => ({ ...f, aiCredits: Math.round(usd * 1000) }));
                }}
                placeholder="e.g. 15 for $15 worth"
                className="mt-1 w-full rounded border border-white/10 bg-black/30 px-4 py-2 text-sm text-white"
              />
            </label>
            <label className="block">
              <span className="text-xs text-white/75">Server cost (USD)</span>
              <input
                type="number"
                step="0.01"
                value={form.serverCostUsd}
                onChange={(e) => setForm((f) => ({ ...f, serverCostUsd: parseFloat(e.target.value) || 0 }))}
                placeholder="20"
                className="mt-1 w-full rounded border border-white/10 bg-black/30 px-4 py-2 text-sm text-white"
              />
            </label>
            <label className="block">
              <span className="text-xs text-white/75">Max agents</span>
              <input
                type="number"
                value={form.maxAgents}
                onChange={(e) => setForm((f) => ({ ...f, maxAgents: parseInt(e.target.value, 10) || 0 }))}
                className="mt-1 w-full rounded border border-white/10 bg-black/30 px-4 py-2 text-sm text-white"
              />
            </label>
            <label className="block md:col-span-2">
              <span className="text-xs text-white/75">Features (text)</span>
              <textarea
                value={form.features}
                onChange={(e) => setForm((f) => ({ ...f, features: e.target.value }))}
                rows={3}
                className="mt-1 w-full rounded border border-white/10 bg-black/30 px-4 py-2 text-sm text-white"
              />
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={form.active}
                onChange={(e) => setForm((f) => ({ ...f, active: e.target.checked }))}
                className="rounded"
              />
              <span className="text-xs text-white/75">Active</span>
            </label>
          </div>
          <div className="mt-4 flex gap-2">
            <button
              type="button"
              onClick={save}
              disabled={busy}
              className="rounded bg-white px-4 py-2 text-sm font-semibold text-black disabled:opacity-70"
            >
              {busy ? "Saving..." : "Save"}
            </button>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="admin-btn"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {msg && (
        <div
          className={`rounded border px-4 py-3 text-xs ${
            errorType === "error"
              ? "border-red-500/30 bg-red-500/10 text-red-200"
              : "border-emerald-500/20 bg-emerald-500/10 text-emerald-100"
          }`}
        >
          {msg}
        </div>
      )}

      <div className="admin-table-wrap overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-[11px] font-medium">
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Price</th>
              <th className="px-4 py-3">AI Credits</th>
              <th className="px-4 py-3">Active</th>
              <th className="px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {plans.map((p) => (
              <tr key={p.id} className="text-white/85 hover:bg-[#28292e]">
                <td className="px-4 py-3">{p.name}</td>
                <td className="px-4 py-3">
                  ${(p.priceUsd ?? 0).toFixed(2)}/{p.interval === "one_time" ? "one-time" : "mo"}
                </td>
                <td className="px-4 py-3">{(p.aiCredits ?? 0).toLocaleString()} credits</td>
                <td className="px-4 py-3">{p.active ? "Yes" : "No"}</td>
                <td className="px-4 py-3">
                  <ActionsDropdown
                    plan={p}
                    onEdit={openEdit}
                    onDelete={remove}
                    busy={busy}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
