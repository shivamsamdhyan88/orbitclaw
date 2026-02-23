"use client";

import { useState, useRef, useEffect } from "react";

const MODELS = [
  { id: "claude" as const, label: "Claude Opus 4.5", subtitle: "Best quality", icon: <img src="https://upload.wikimedia.org/wikipedia/commons/b/b0/Claude_AI_symbol.svg" alt="Claude" className="h-5 w-5 object-contain" /> },
  { id: "gpt" as const, label: "GPT-5.2", subtitle: "Balanced", icon: <img src="https://upload.wikimedia.org/wikipedia/commons/0/04/ChatGPT_logo.svg" alt="ChatGPT" className="h-5 w-5 object-contain" /> },
  { id: "gemini" as const, label: "Gemini 3 Flash", subtitle: "Fast", icon: <img src="https://upload.wikimedia.org/wikipedia/commons/1/1d/Google_Gemini_icon_2025.svg" alt="Gemini" className="h-5 w-5 object-contain" /> },
];

function cx(...classes: Array<string | false | undefined | null>) {
  return classes.filter(Boolean).join(" ");
}

function SelectCard({
  title,
  items,
  value,
  onChange,
}: {
  title: string;
  items: { id: string; label: string; subtitle?: string; icon: React.ReactNode }[];
  value: string;
  onChange: (id: string) => void;
}) {
  return (
    <div>
      <div className="text-xs font-medium text-[#666666]">{title}</div>
      <div className="mt-2 grid grid-cols-3 gap-2">
        {items.map((i) => {
          const selected = i.id === value;
          return (
            <button
              key={i.id}
              type="button"
              onClick={() => onChange(i.id)}
              className={cx(
                "relative flex min-h-[52px] w-full items-center justify-start gap-2 rounded-xl px-3 text-left transition-all",
                selected
                  ? "bg-[#f3f4f6] border-2 border-black/20 text-[#1e1e1e]"
                  : "bg-[#f8fafc] border border-black/10 text-[#1e1e1e] hover:bg-white hover:border-black/15"
              )}
            >
              <span className={cx(
                "inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg",
                selected ? "bg-black/10 text-[#1e1e1e]" : "bg-white text-[#666666]"
              )}>
                {i.icon}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-xs font-semibold">{i.label}</span>
                {i.subtitle ? (
                  <span className="block truncate text-[10px] text-[#666666]">{i.subtitle}</span>
                ) : null}
              </span>
              {selected && <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[#1e1e1e] text-sm">✓</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function DeployAgentModal({
  open,
  onClose,
  onSuccess,
}: {
  open: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}) {
  const [botName, setBotName] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [model, setModel] = useState<"claude" | "gpt" | "gemini">("claude");
  const [planId, setPlanId] = useState<string | null>(null);
  const [plans, setPlans] = useState<{ id: string; name: string; slug: string; priceUsd: number; interval: string }[]>([]);
  const [telegramToken, setTelegramToken] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const avatarInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    fetch("/api/plans")
      .then((r) => r.json())
      .then((d: { plans?: typeof plans; defaultPlanId?: string | null }) => {
        const list = d.plans ?? [];
        setPlans(list);
        if (d.defaultPlanId && list.some((p) => p.id === d.defaultPlanId)) {
          setPlanId(d.defaultPlanId);
        } else if (list.length > 0) {
          const firstWithPrice = list.find((p) => (p.priceUsd ?? 0) > 0);
          setPlanId(firstWithPrice?.id ?? list[0].id);
        }
      })
      .catch(() => {});
  }, [open]);

  async function uploadAvatar(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("type", "avatar");
      const res = await fetch("/api/app/upload", { method: "POST", body: fd });
      if (!res.ok) throw new Error("Upload failed");
      const data = (await res.json()) as { url?: string };
      setAvatarUrl(data.url ?? "");
    } catch {
      setError("Avatar upload failed");
    }
    e.target.value = "";
  }

  async function deploy() {
    setError(null);
    if (telegramToken.trim().length < 10) {
      setError("Telegram bot token is required.");
      return;
    }
    const selectedPlanId = planId || plans.find((p) => (p.priceUsd ?? 0) > 0)?.id;
    if (!selectedPlanId && plans.length > 0) {
      setError("Please select a plan.");
      return;
    }
    if (plans.length === 0) {
      setError("No plans configured. Contact admin.");
      return;
    }

    setSubmitting(true);
    try {
      const [paymentMethodsRes, prepareRes] = await Promise.all([
        fetch("/api/payment-methods", { credentials: "include" }),
        fetch("/api/deploy/prepare", {
          method: "POST",
          headers: { "content-type": "application/json" },
          credentials: "include",
          body: JSON.stringify({
            defaultModel: model,
            planId: selectedPlanId,
            telegramBotToken: telegramToken.trim(),
            botName: botName.trim() || null,
            avatarUrl: avatarUrl || null,
          }),
        }),
      ]);

      if (!prepareRes.ok) {
        if (prepareRes.status === 401) {
          setError("Your session expired. Please sign in again.");
          return;
        }
        const data = (await prepareRes.json().catch(() => null)) as { error?: string } | null;
        throw new Error(data?.error || "Failed to create deployment.");
      }

      const prepareData = (await prepareRes.json()) as { pendingDeploymentId: string };
      const paymentMethods = (await paymentMethodsRes.json()) as { stripeEnabled?: boolean; paypalEnabled?: boolean };
      const hasPayment = paymentMethods.stripeEnabled || paymentMethods.paypalEnabled;

      if (hasPayment) {
        onClose();
        onSuccess?.();
        window.location.href = `/deploy/payment?pending=${encodeURIComponent(prepareData.pendingDeploymentId)}`;
      } else {
        setError("No payment methods configured. Contact admin to enable Stripe or PayPal.");
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Deploy failed");
    } finally {
      setSubmitting(false);
    }
  }

  if (!open) return null;

  const planItems = plans.map((p) => {
    const priceUsd = p.priceUsd ?? 0;
    const priceStr = priceUsd > 0 ? `$${priceUsd}/mo` : "Contact admin";
    return {
      id: p.id,
      label: p.name,
      subtitle: priceStr,
      icon: <span className="text-sm font-semibold text-[#666666]">$</span>,
    };
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="w-full max-w-lg rounded-2xl bg-white border border-black/[0.08] p-6 shadow-xl">
        <div className="flex items-center justify-between mb-5">
          <div className="text-lg font-semibold text-[#1e1e1e]">Deploy agent</div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-2 text-[#666666] hover:text-[#1e1e1e] hover:bg-black/[0.04]"
            aria-label="Close"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="space-y-4">
          <SelectCard
            title="Which model do you want as default?"
            items={MODELS}
            value={model}
            onChange={(id) => setModel(id as "claude" | "gpt" | "gemini")}
          />

          {plans.length > 0 && (
            <SelectCard
              title="Which plan do you want?"
              items={planItems}
              value={planId ?? plans[0]?.id ?? ""}
              onChange={(id) => setPlanId(id)}
            />
          )}

          <div>
            <label className="block text-xs font-medium text-[#666666]">Telegram bot token</label>
            <input
              value={telegramToken}
              onChange={(e) => setTelegramToken(e.target.value)}
              placeholder="123456:ABCDEF..."
              className="mt-2 h-11 w-full rounded-xl bg-[#f8fafc] border border-black/10 px-4 text-sm text-[#1e1e1e] placeholder:text-[#999999] focus:outline-none focus:ring-2 focus:ring-black/20 focus:border-black/20"
              autoComplete="off"
            />
            <div className="mt-1 text-[11px] text-[#666666]">Create via @BotFather on Telegram</div>
          </div>

          <details className="group">
            <summary className="cursor-pointer text-xs font-medium text-[#666666] hover:text-[#1e1e1e]">
              Optional: Bot name & avatar
            </summary>
            <div className="mt-3 space-y-3 pl-0">
              <label className="block">
                <span className="text-xs font-medium text-[#666666]">Bot name</span>
                <input
                  value={botName}
                  onChange={(e) => setBotName(e.target.value)}
                  placeholder="My Assistant"
                  className="mt-2 h-10 w-full rounded-xl bg-[#f8fafc] border border-black/10 px-4 text-sm text-[#1e1e1e] placeholder:text-[#999999] focus:outline-none focus:ring-2 focus:ring-black/20 focus:border-black/20"
                />
              </label>
              <div>
                <span className="text-xs font-medium text-[#666666]">Avatar</span>
                <input type="file" ref={avatarInputRef} className="hidden" accept="image/*" onChange={uploadAvatar} />
                <div className="mt-2 flex items-center gap-3">
                  {avatarUrl ? (
                    <img src={avatarUrl} alt="" className="h-10 w-10 rounded-xl object-cover" />
                  ) : (
                    <div className="h-10 w-10 rounded-xl bg-[#f8fafc] border border-black/10 flex items-center justify-center text-[10px] text-[#666666]">
                      No avatar
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => avatarInputRef.current?.click()}
                    className="rounded-xl bg-[#f8fafc] border border-black/10 px-3 py-1.5 text-xs text-[#1e1e1e] hover:bg-white hover:border-black/15 transition"
                  >
                    Upload
                  </button>
                </div>
              </div>
            </div>
          </details>
        </div>

        {error && (
          <div className="mt-4 rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-xs text-red-700">
            {error}
          </div>
        )}

        <div className="mt-6">
          <button
            type="button"
            onClick={deploy}
            disabled={submitting}
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#1e1e1e] px-4 text-sm font-semibold text-white transition hover:bg-[#333333] disabled:opacity-70"
          >
            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M13 2 3 14h8l-1 8 11-14h-8l0-6Z" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            {submitting ? "Creating deployment..." : "Deploy"}
          </button>
        </div>
      </div>
    </div>
  );
}
