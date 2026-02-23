"use client";

import { useState, useRef, useEffect } from "react";
import { withMargin } from "@/lib/allowed-models";

type AllowedModel = {
  modelId: string;
  modelName: string;
  provider: string;
  costInputPer1kUsd: number;
  costOutputPer1kUsd: number;
};

type ModelRow = {
  id: string;
  modelId: string;
  modelName: string;
  provider: string;
  costPer1kUsd: number;
  sellingPricePer1kUsd: number;
  costInputPer1kUsd?: number;
  costOutputPer1kUsd?: number;
  sellingInputPer1kUsd?: number;
  sellingOutputPer1kUsd?: number;
  active: boolean;
  marginInputPercent?: number;
  marginOutputPercent?: number;
  creditsPer1kInput?: number;
  creditsPer1kOutput?: number;
};

function ActionsDropdown({
  model,
  onEdit,
  onDelete,
  busy,
}: {
  model: ModelRow;
  onEdit: (m: ModelRow) => void;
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
              onEdit(model);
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
              onDelete(model.id);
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

export function ModelsClient({
  allowedModels,
  initialModels,
}: {
  allowedModels: AllowedModel[];
  initialModels: ModelRow[];
}) {
  const [models, setModels] = useState(initialModels);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<ModelRow | null>(null);
  const [selectedAllowed, setSelectedAllowed] = useState<string>("");
  const [form, setForm] = useState({
    modelId: "",
    modelName: "",
    provider: "openai",
    costInputPer1kUsd: 0,
    costOutputPer1kUsd: 0,
    sellingInputPer1kUsd: 0,
    sellingOutputPer1kUsd: 0,
  });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const existingIds = new Set(models.map((m) => m.modelId.toLowerCase()));
  const availableToAdd = allowedModels.filter((a) => !existingIds.has(a.modelId.toLowerCase()));

  function openCreate() {
    setEditing(null);
    setSelectedAllowed("");
    setForm({
      modelId: "",
      modelName: "",
      provider: "openai",
      costInputPer1kUsd: 0,
      costOutputPer1kUsd: 0,
      sellingInputPer1kUsd: 0,
      sellingOutputPer1kUsd: 0,
    });
    setShowForm(true);
  }

  function selectAllowed(modelId: string) {
    setSelectedAllowed(modelId);
    const m = allowedModels.find((a) => a.modelId === modelId);
    if (!m) return;
    const { sellIn, sellOut } = withMargin(m.costInputPer1kUsd, m.costOutputPer1kUsd, 30);
    setForm({
      modelId: m.modelId,
      modelName: m.modelName,
      provider: m.provider,
      costInputPer1kUsd: m.costInputPer1kUsd,
      costOutputPer1kUsd: m.costOutputPer1kUsd,
      sellingInputPer1kUsd: sellIn,
      sellingOutputPer1kUsd: sellOut,
    });
  }

  function openAddSelected() {
    if (!selectedAllowed) return;
    setEditing(null);
    selectAllowed(selectedAllowed);
    setShowForm(true);
  }

  function openEdit(m: ModelRow) {
    setEditing(m);
    const costIn = m.costInputPer1kUsd ?? m.costPer1kUsd ?? 0;
    const costOut = m.costOutputPer1kUsd ?? m.costPer1kUsd ?? 0;
    const sellIn = m.sellingInputPer1kUsd ?? m.sellingPricePer1kUsd ?? 0;
    const sellOut = m.sellingOutputPer1kUsd ?? m.sellingPricePer1kUsd ?? 0;
    setForm({
      modelId: m.modelId,
      modelName: m.modelName,
      provider: m.provider,
      costInputPer1kUsd: costIn,
      costOutputPer1kUsd: costOut,
      sellingInputPer1kUsd: sellIn,
      sellingOutputPer1kUsd: sellOut,
    });
    setShowForm(true);
  }

  function applyMargin(marginPercent: number) {
    setForm((f) => ({
      ...f,
      sellingInputPer1kUsd: f.costInputPer1kUsd * (1 + marginPercent / 100),
      sellingOutputPer1kUsd: f.costOutputPer1kUsd * (1 + marginPercent / 100),
    }));
  }

  async function save() {
    setBusy(true);
    setMsg(null);
    try {
      if (editing) {
        const res = await fetch(`/api/admin/models/${editing.id}`, {
          method: "PATCH",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            modelName: form.modelName,
            provider: form.provider,
            costInputPer1kUsd: form.costInputPer1kUsd,
            costOutputPer1kUsd: form.costOutputPer1kUsd,
            sellingInputPer1kUsd: form.sellingInputPer1kUsd,
            sellingOutputPer1kUsd: form.sellingOutputPer1kUsd,
          }),
        });
        if (!res.ok) throw new Error("Failed");
        const { model } = await res.json();
        setModels((prev) =>
          prev.map((p) => (p.id === model.id ? { ...p, ...model } : p))
        );
      } else {
        const res = await fetch("/api/admin/models", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(form),
        });
        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          throw new Error((err as { error?: string }).error || "Failed");
        }
        const { model } = await res.json();
        setModels((prev) => [...prev, { ...model }]);
        setSelectedAllowed("");
      }
      setShowForm(false);
      setMsg("Saved.");
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Failed.");
    } finally {
      setBusy(false);
    }
  }

  async function remove(id: string) {
    if (!confirm("Delete this model?")) return;
    setBusy(true);
    try {
      await fetch(`/api/admin/models/${id}`, { method: "DELETE" });
      setModels((prev) => prev.filter((p) => p.id !== id));
    } finally {
      setBusy(false);
    }
  }

  async function seedMissing() {
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch("/api/admin/models/seed", { method: "POST" });
      if (!res.ok) throw new Error("Seed failed");
      const { added } = await res.json();
      setMsg(added.length ? `Added: ${added.join(", ")}` : "No new models to add.");
      if (added.length) {
        const list = await fetch("/api/admin/models").then((r) => r.json());
        setModels(list.models);
      }
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Seed failed.");
    } finally {
      setBusy(false);
    }
  }

  async function cleanupInvalid() {
    if (!confirm("Remove models not in allowed list?")) return;
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch("/api/admin/models/cleanup", { method: "POST" });
      if (!res.ok) throw new Error("Cleanup failed");
      const { removed } = await res.json();
      setMsg(removed.length ? `Removed: ${removed.join(", ")}` : "No invalid models.");
      if (removed.length) {
        const list = await fetch("/api/admin/models").then((r) => r.json());
        setModels(list.models);
      }
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Cleanup failed.");
    } finally {
      setBusy(false);
    }
  }

  const marginIn =
    form.costInputPer1kUsd > 0
      ? ((form.sellingInputPer1kUsd - form.costInputPer1kUsd) / form.costInputPer1kUsd) * 100
      : 0;
  const marginOut =
    form.costOutputPer1kUsd > 0
      ? ((form.sellingOutputPer1kUsd - form.costOutputPer1kUsd) / form.costOutputPer1kUsd) * 100
      : 0;
  const creditsIn = form.sellingInputPer1kUsd * 1000;
  const creditsOut = form.sellingOutputPer1kUsd * 1000;

  return (
    <div className="space-y-6">
      <div className="admin-card p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-sm font-semibold text-white/85">Model pricing</div>
            <div className="mt-1 text-xs text-white/55">
              Add from allowed list only. Model ID, name, provider auto-fill. Use &quot;Apply 30% margin&quot; for default pricing.
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={selectedAllowed}
              onChange={(e) => selectAllowed(e.target.value)}
              className="admin-input min-w-[180px] py-2"
            >
              <option value="">Choose model to add…</option>
              {availableToAdd.map((a) => (
                <option key={a.modelId} value={a.modelId}>
                  {a.modelName} ({a.modelId})
                </option>
              ))}
              {availableToAdd.length === 0 && (
                <option value="" disabled>All allowed models added</option>
              )}
            </select>
            <button
              type="button"
              onClick={openAddSelected}
              disabled={!selectedAllowed}
              className="admin-btn-primary"
            >
              Add selected
            </button>
            <button
              type="button"
              onClick={seedMissing}
              disabled={busy || availableToAdd.length === 0}
              className="admin-btn"
            >
              {busy ? "…" : "Seed missing (30% margin)"}
            </button>
            <button
              type="button"
              onClick={cleanupInvalid}
              disabled={busy}
              className="admin-btn text-amber-400 hover:text-amber-300"
            >
              Remove invalid
            </button>
          </div>
        </div>
      </div>

      {showForm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
          onClick={() => setShowForm(false)}
        >
          <div
            className="admin-card max-h-[90vh] w-full max-w-lg overflow-y-auto p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="text-sm font-semibold text-white/85 mb-4">
              {editing ? "Edit model" : "New model"}
            </div>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <label className="block">
                <span className="text-xs text-white/75">Model ID</span>
                <input
                  value={form.modelId}
                  readOnly
                  className="admin-input mt-1 w-full bg-white/5 text-white/70"
                />
              </label>
              <label className="block">
                <span className="text-xs text-white/75">Display name</span>
                <input
                  value={form.modelName}
                  readOnly
                  className="admin-input mt-1 w-full bg-white/5 text-white/70"
                />
              </label>
              <label className="block">
                <span className="text-xs text-white/75">Provider</span>
                <input
                  value={form.provider}
                  readOnly
                  className="admin-input mt-1 w-full bg-white/5 text-white/70 capitalize"
                />
              </label>
              <label className="block">
                <span className="text-xs text-white/75">Your cost Input (USD per 1K tokens)</span>
                <input
                  type="number"
                  step="0.000001"
                  value={form.costInputPer1kUsd || ""}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, costInputPer1kUsd: parseFloat(e.target.value) || 0 }))
                  }
                  placeholder="0.005"
                  className="admin-input mt-1 w-full"
                />
              </label>
              <label className="block">
                <span className="text-xs text-white/75">Your cost Output (USD per 1K tokens)</span>
                <input
                  type="number"
                  step="0.000001"
                  value={form.costOutputPer1kUsd || ""}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, costOutputPer1kUsd: parseFloat(e.target.value) || 0 }))
                  }
                  placeholder="0.025"
                  className="admin-input mt-1 w-full"
                />
              </label>
              <label className="block">
                <span className="text-xs text-white/75">API price Input (USD per 1K tokens)</span>
                <input
                  type="number"
                  step="0.000001"
                  value={form.sellingInputPer1kUsd || ""}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      sellingInputPer1kUsd: parseFloat(e.target.value) || 0,
                    }))
                  }
                  placeholder="0.007"
                  className="admin-input mt-1 w-full"
                />
              </label>
              <label className="block">
                <span className="text-xs text-white/75">API price Output (USD per 1K tokens)</span>
                <input
                  type="number"
                  step="0.000001"
                  value={form.sellingOutputPer1kUsd || ""}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      sellingOutputPer1kUsd: parseFloat(e.target.value) || 0,
                    }))
                  }
                  placeholder="0.035"
                  className="admin-input mt-1 w-full"
                />
              </label>
              <div className="block md:col-span-2 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => applyMargin(30)}
                  className="text-xs text-blue-400 hover:text-blue-300"
                >
                  Apply 30% margin
                </button>
                <button
                  type="button"
                  onClick={() => applyMargin(40)}
                  className="text-xs text-blue-400 hover:text-blue-300"
                >
                  Apply 40% margin
                </button>
                <button
                  type="button"
                  onClick={() => applyMargin(50)}
                  className="text-xs text-blue-400 hover:text-blue-300"
                >
                  Apply 50% margin
                </button>
              </div>
              <div className="block md:col-span-2">
                <div className="text-xs text-white/55">
                  Input: Margin {marginIn.toFixed(1)}% · Credits/1K: {creditsIn.toFixed(1)} · Output: Margin {marginOut.toFixed(1)}% · Credits/1K: {creditsOut.toFixed(1)}
                </div>
              </div>
            </div>
            <div className="mt-4 flex gap-2">
              <button type="button" onClick={save} disabled={busy} className="admin-btn-primary">
                {busy ? "Saving..." : "Save"}
              </button>
              <button type="button" onClick={() => setShowForm(false)} className="admin-btn">
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {msg && (
        <div className="rounded border border-emerald-500/20 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-100">
          {msg}
        </div>
      )}

      <div className="admin-table-wrap overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-[11px] font-medium">
              <th className="px-4 py-3">Model</th>
              <th className="px-4 py-3">Provider</th>
              <th className="px-4 py-3">Cost In/Out</th>
              <th className="px-4 py-3">Price In/Out</th>
              <th className="px-4 py-3">Margin In/Out</th>
              <th className="px-4 py-3">Credits In/Out</th>
              <th className="px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {models.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-white/50">
                  No models. Choose from dropdown or click &quot;Seed missing (30% margin)&quot; to add all allowed models.
                </td>
              </tr>
            ) : (
              models.map((m) => {
                const costIn = m.costInputPer1kUsd ?? m.costPer1kUsd ?? 0;
                const costOut = m.costOutputPer1kUsd ?? m.costPer1kUsd ?? 0;
                const sellIn = m.sellingInputPer1kUsd ?? m.sellingPricePer1kUsd ?? 0;
                const sellOut = m.sellingOutputPer1kUsd ?? m.sellingPricePer1kUsd ?? 0;
                const credIn = m.creditsPer1kInput ?? sellIn * 1000;
                const credOut = m.creditsPer1kOutput ?? sellOut * 1000;
                const margIn = m.marginInputPercent ?? (costIn > 0 ? ((sellIn - costIn) / costIn) * 100 : 0);
                const margOut = m.marginOutputPercent ?? (costOut > 0 ? ((sellOut - costOut) / costOut) * 100 : 0);
                return (
                  <tr key={m.id} className="text-white/85 hover:bg-[#28292e]">
                    <td className="px-4 py-3">
                      <span className="font-medium">{m.modelName}</span>
                      <span className="ml-1 text-white/50">({m.modelId})</span>
                    </td>
                    <td className="px-4 py-3 capitalize">{m.provider}</td>
                    <td className="px-4 py-3 text-xs">${costIn.toFixed(4)} / ${costOut.toFixed(4)}</td>
                    <td className="px-4 py-3 text-xs">${sellIn.toFixed(4)} / ${sellOut.toFixed(4)}</td>
                    <td className="px-4 py-3 text-xs">{margIn.toFixed(0)}% / {margOut.toFixed(0)}%</td>
                    <td className="px-4 py-3 text-xs">{credIn.toFixed(0)} / {credOut.toFixed(0)}</td>
                    <td className="px-4 py-3">
                      <ActionsDropdown
                        model={m}
                        onEdit={openEdit}
                        onDelete={remove}
                        busy={busy}
                      />
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
