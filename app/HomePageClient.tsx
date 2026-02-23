"use client";

import { useMemo, useState, useEffect } from "react";
import Link from "next/link";
import { signOut, useSession } from "next-auth/react";

type ModelId = "claude" | "gpt" | "gemini";
type ChannelId = "telegram" | "discord" | "whatsapp";

type SelectCard = {
  id: string;
  label: string;
  subtitle?: string;
  icon: React.ReactNode;
  disabled?: boolean;
  badge?: string;
};

type InitialSiteSettings = {
  logoUrl?: string | null;
  websiteName?: string;
  signupEnabled?: boolean;
};

function cx(...classes: Array<string | false | undefined | null>) {
  return classes.filter(Boolean).join(" ");
}

function SectionHeader({
  badge,
  headingMain,
  headingEmphasis,
  subheading,
}: {
  badge: string;
  headingMain: string;
  headingEmphasis: string;
  subheading: string;
}) {
  return (
    <div className="text-center">
      <div className="inline-flex items-center gap-2 rounded-full border border-black/10 bg-white px-4 py-1.5 shadow-sm">
        <svg className="h-3.5 w-3.5 text-[#1e1e1e]" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
          <path d="M12 2l2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5L12 2z" />
        </svg>
        <span className="text-[11px] font-medium uppercase tracking-wider text-[#1e1e1e]">{badge}</span>
      </div>
      <h2 className="mt-4 text-2xl font-bold tracking-tight text-[#1e1e1e] md:text-3xl">
        {headingMain}{headingEmphasis}
      </h2>
      <p className="mt-3 text-base text-[#666666]">{subheading}</p>
    </div>
  );
}

function BrandHeader({ authed, logoUrl, websiteName, signupEnabled }: { authed: boolean; logoUrl?: string | null; websiteName?: string; signupEnabled?: boolean }) {
  return (
    <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-xl border-b border-black/[0.08] shadow-sm">
      <div className="mx-auto flex w-full max-w-6xl items-center gap-4 px-5 py-4">
        <Link href="/" className="flex items-center gap-2.5 min-w-0">
          {logoUrl ? (
            <img src={logoUrl} alt={websiteName || "Logo"} className="h-8 w-8 shrink-0 rounded-xl object-contain" />
          ) : null}
          <span className="min-w-0 truncate text-sm font-semibold tracking-tight text-[#1e1e1e]">
            {websiteName || "OpenClaw"}
          </span>
        </Link>

        <nav className="hidden flex-1 items-center justify-center gap-8 text-sm font-medium text-[#666666] md:flex">
          <Link href="/" className="transition hover:text-[#1e1e1e]">Home</Link>
          <a href="#steps" className="transition hover:text-[#1e1e1e]">How it works</a>
          <a href="#pricing" className="transition hover:text-[#1e1e1e]">Pricing</a>
          <a href="#faq" className="transition hover:text-[#1e1e1e]">FAQ</a>
        </nav>

        <div className="ml-auto flex items-center gap-3">
          <Link href={authed ? "/app" : "/login"} className="inline-flex h-10 items-center justify-center rounded-xl px-4 text-sm font-medium text-[#666666] transition hover:text-[#1e1e1e] hover:bg-black/[0.04]">
            {authed ? "Dashboard" : "Log in"}
          </Link>
          {signupEnabled !== false && (
            <Link href="/signup" className="inline-flex h-10 items-center justify-center rounded-xl bg-[#1e1e1e] px-4 text-sm font-semibold text-white transition hover:bg-[#333333] shadow-sm">
              Sign up
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}

function GoogleButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group inline-flex h-11 w-full items-center justify-center gap-3 rounded-2xl bg-white border border-black/10 px-4 text-sm font-medium text-[#1e1e1e] transition hover:bg-[#f8fafc] shadow-sm"
    >
      <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-white shadow-sm">
        <svg
          width="18"
          height="18"
          viewBox="0 0 48 48"
          aria-hidden="true"
        >
          <path
            fill="#FFC107"
            d="M43.611 20.083H42V20H24v8h11.303C33.668 32.91 29.248 36 24 36c-6.627 0-12-5.373-12-12s5.373-12 12-12c3.059 0 5.842 1.154 7.963 3.037l5.657-5.657C34.047 6.053 29.268 4 24 4 16.318 4 9.656 8.337 6.306 14.691z"
          />
          <path
            fill="#FF3D00"
            d="M6.306 14.691l6.571 4.819C14.655 16.108 18.961 12 24 12c3.059 0 5.842 1.154 7.963 3.037l5.657-5.657C34.047 6.053 29.268 4 24 4 16.318 4 9.656 8.337 6.306 14.691z"
          />
          <path
            fill="#4CAF50"
            d="M24 44c5.166 0 9.86-1.977 13.409-5.192l-6.19-5.238C29.211 35.091 26.715 36 24 36c-5.228 0-9.636-3.066-11.28-7.454l-6.52 5.025C9.518 39.556 16.227 44 24 44z"
          />
          <path
            fill="#1976D2"
            d="M43.611 20.083H42V20H24v8h11.303a12.07 12.07 0 0 1-4.087 5.571l.003-.002 6.19 5.238C36.971 39.205 44 34 44 24c0-1.341-.138-2.65-.389-3.917z"
          />
        </svg>
      </span>
      <span>Sign in with Google</span>
    </button>
  );
}

function FaqAccordionItem({
  question,
  answer,
  isOpen,
  onToggle,
}: {
  question: string;
  answer: string;
  isOpen: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="rounded-2xl bg-transparent border border-black/[0.08] transition hover:border-black/15 overflow-hidden">
      <button
        type="button"
        onClick={onToggle}
        className="w-full flex items-center justify-between gap-4 px-6 py-4 text-left"
      >
        <span className="text-base font-semibold text-[#1e1e1e]">{question}</span>
        <span
          className={cx(
            "shrink-0 w-8 h-8 flex items-center justify-center rounded-full bg-black/5 transition-transform duration-200",
            isOpen && "rotate-180"
          )}
        >
          <svg className="w-4 h-4 text-[#1e1e1e]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </span>
      </button>
      <div
        className={cx(
          "grid transition-[grid-template-rows] duration-200 ease-out",
          isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
        )}
      >
        <div className="overflow-hidden">
          <div className="px-6 pb-4 pt-0 text-sm text-[#666666]">{answer}</div>
        </div>
      </div>
    </div>
  );
}

function SelectGrid({
  title,
  items,
  value,
  onChange,
}: {
  title: string;
  items: readonly SelectCard[];
  value: string;
  onChange: (id: string) => void;
}) {
  return (
    <div>
      <div className="text-sm font-medium text-[#1e1e1e]">{title}</div>
      <div className="mt-3 grid grid-cols-3 gap-3">
        {items.map((i) => {
          const selected = i.id === value;
          return (
            <button
              key={i.id}
              type="button"
              disabled={i.disabled}
              onClick={() => onChange(i.id)}
              className={cx(
                "relative flex min-h-[60px] w-full items-center justify-start gap-3 rounded-2xl px-4 text-left transition-all duration-200",
                selected
                  ? "bg-[#f3f4f6] border-2 border-black/20 text-[#1e1e1e] shadow-sm"
                  : "bg-[#f8fafc] border border-black/10 text-[#1e1e1e] hover:bg-white hover:border-black/15",
                i.disabled && "cursor-not-allowed opacity-40 hover:bg-[#f8fafc]"
              )}
            >
              <span className={cx(
                "inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl",
                selected ? "bg-black/10 text-[#1e1e1e]" : "bg-white text-[#666666]"
              )}>
                {i.icon}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold">
                  {i.label}
                </span>
                {i.subtitle ? (
                  <span className="block truncate text-[11px] text-[#666666] mt-0.5">
                    {i.subtitle}
                  </span>
                ) : null}
              </span>
              {selected && (
                <span className="absolute right-4 top-1/2 -translate-y-1/2 text-[#1e1e1e]">✓</span>
              )}
              {i.badge ? (
                <span className="absolute right-3 top-3 rounded-full bg-black/5 px-2 py-0.5 text-[10px] text-[#666666]">
                  {i.badge}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default function HomePageClient({ initialSiteSettings }: { initialSiteSettings: InitialSiteSettings }) {
  const serverCapacityLeft = 11;

  const models = useMemo(
    () =>
      [
        {
          id: "claude",
          label: "Claude Opus 4.5",
          subtitle: "Best quality",
          icon: (
            <img src="https://upload.wikimedia.org/wikipedia/commons/b/b0/Claude_AI_symbol.svg" alt="Claude" className="h-6 w-6 object-contain" />
          ),
        },
        {
          id: "gpt",
          label: "GPT-5.2",
          subtitle: "Balanced",
          icon: (
            <img src="https://upload.wikimedia.org/wikipedia/commons/0/04/ChatGPT_logo.svg" alt="ChatGPT" className="h-6 w-6 object-contain" />
          ),
        },
        {
          id: "gemini",
          label: "Gemini 3 Flash",
          subtitle: "Fast",
          icon: (
            <img src="https://upload.wikimedia.org/wikipedia/commons/1/1d/Google_Gemini_icon_2025.svg" alt="Gemini" className="h-6 w-6 object-contain" />
          ),
        },
      ] as const satisfies readonly SelectCard[],
    []
  );

  const channels = useMemo(
    () =>
      [
        {
          id: "telegram",
          label: "Telegram",
          subtitle: "Bot token required",
          icon: (
            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="currentColor">
              <path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z"/>
            </svg>
          ),
        },
        {
          id: "discord",
          label: "Discord",
          subtitle: "Coming soon",
          icon: <span className="text-sm font-semibold text-current">D</span>,
          disabled: true,
          badge: "Coming soon",
        },
        {
          id: "whatsapp",
          label: "WhatsApp",
          subtitle: "Coming soon",
          icon: <span className="text-sm font-semibold text-current">W</span>,
          disabled: true,
          badge: "Coming soon",
        },
      ] as const satisfies readonly SelectCard[],
    []
  );

  const [model, setModel] = useState<ModelId>("claude");
  const [channel, setChannel] = useState<ChannelId>("telegram");
  const [telegramToken, setTelegramToken] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [plans, setPlans] = useState<{ id: string; name: string; slug: string; priceUsd: number; interval: string }[]>([]);
  const [planId, setPlanId] = useState<string | null>(null);

  const session = useSession();
  const [siteSettings, setSiteSettings] = useState<InitialSiteSettings>(initialSiteSettings);
  const [openFaqIndex, setOpenFaqIndex] = useState<number>(-1);

  useEffect(() => {
    fetch("/api/site-settings")
      .then((r) => r.json())
      .then((d) => setSiteSettings(d))
      .catch(() => {});
  }, []);

  useEffect(() => {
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
  }, []);

  async function onDeploy() {
    setError(null);
    if (session.status !== "authenticated") {
      setError("Please sign in to deploy.");
      return;
    }
    if (channel === "telegram" && telegramToken.trim().length < 10) {
      setError("Please paste your Telegram bot token.");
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
            channel,
            planId: planId || (plans.find((p) => (p.priceUsd ?? 0) > 0)?.id),
            telegramBotToken: channel === "telegram" ? telegramToken.trim() : null,
          }),
        }),
      ]);

      if (!prepareRes.ok) {
        if (prepareRes.status === 401) {
          setError("Your session expired. Please sign in again.");
          window.location.href = "/login?callbackUrl=" + encodeURIComponent("/");
          return;
        }
        const data = (await prepareRes.json().catch(() => null)) as { error?: string } | null;
        throw new Error(data?.error || "Failed to create deployment.");
      }

      const prepareData = (await prepareRes.json()) as { pendingDeploymentId: string };
      const paymentMethods = (await paymentMethodsRes.json()) as { stripeEnabled?: boolean; paypalEnabled?: boolean };
      const hasPayment = paymentMethods.stripeEnabled || paymentMethods.paypalEnabled;

      if (hasPayment) {
        window.location.href = `/deploy/payment?pending=${encodeURIComponent(prepareData.pendingDeploymentId)}`;
      } else {
        setError("No payment methods configured. Contact admin to enable Stripe or PayPal.");
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="home-page-shell min-h-screen bg-[#f8fafc] text-[#1e1e1e] relative">
      <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <div className="absolute left-1/2 top-[-20%] h-[600px] w-[800px] -translate-x-1/2 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(0,0,0,0.03),transparent_70%)] blur-[100px]" />
        <div className="absolute right-[-10%] top-[30%] h-[400px] w-[400px] rounded-full bg-[radial-gradient(circle,rgba(0,0,0,0.02),transparent_70%)] blur-[80px]" />
      </div>

      <BrandHeader
        authed={session.status === "authenticated"}
        logoUrl={siteSettings.logoUrl}
        websiteName={siteSettings.websiteName}
        signupEnabled={siteSettings.signupEnabled}
      />

      <div className="mx-auto flex max-w-6xl flex-col items-center px-5 pb-24 pt-8">
        <div className="mt-12 flex flex-col items-center md:mt-16">
          <h1 className="text-center text-4xl font-bold tracking-tight text-[#1e1e1e] md:text-6xl md:leading-[1.1]">
            Deploy OpenClaw in under a minute
          </h1>
          <p className="mt-5 max-w-xl text-center text-base leading-relaxed text-[#666666] md:text-lg">
            One-click deploy your 24/7 AI assistant. No servers, no config—just connect and go.
          </p>
        </div>

        <div className="mt-12 w-full max-w-3xl rounded-3xl bg-white border border-black/[0.08] p-6 shadow-lg md:p-8">
          <SelectGrid
            title="Which model do you want as default?"
            items={models}
            value={model}
            onChange={(id) => setModel(id as ModelId)}
          />

          {plans.length > 0 ? (
            <div className="mt-6">
              <SelectGrid
                title="Which plan do you want?"
                items={plans.map((p) => {
                  const priceUsd = p.priceUsd ?? 0;
                  const priceStr = priceUsd > 0 ? `$${priceUsd}/mo` : "Contact admin";
                  return {
                    id: p.id,
                    label: p.name,
                    subtitle: priceStr,
                    icon: <span className="text-sm font-semibold text-[#666666]">$</span>,
                  };
                })}
                value={planId ?? plans[0]?.id ?? ""}
                onChange={(id) => setPlanId(id)}
              />
            </div>
          ) : null}

          <div className="mt-6">
            <SelectGrid
              title="Which channel do you want to use for sending messages?"
              items={channels}
              value={channel}
              onChange={(id) => setChannel(id as ChannelId)}
            />
          </div>

          {channel === "telegram" ? (
            <div className="mt-5">
              <label className="text-xs font-medium text-[#666666]">
                Telegram bot token
              </label>
              <input
                value={telegramToken}
                onChange={(e) => setTelegramToken(e.target.value)}
                placeholder="123456:ABCDEF..."
                className="mt-2 h-11 w-full rounded-2xl bg-[#f8fafc] border border-black/10 px-4 text-sm text-[#1e1e1e] placeholder:text-[#999999] outline-none focus:ring-2 focus:ring-black/20 focus:border-black/20"
                autoComplete="off"
                spellCheck={false}
              />
              <div className="mt-2 text-[11px] text-[#666666]">
                Connect Telegram to continue. You create the bot via <span className="font-medium">@BotFather</span>. We only need the token.
              </div>
            </div>
          ) : null}

          <div className="mt-6 space-y-3">
            {session.status !== "authenticated" ? (
              <GoogleButton onClick={() => (window.location.href = "/login")} />
            ) : (
              <div className="flex items-center justify-between rounded-2xl bg-[#f8fafc] border border-black/10 px-4 py-3">
                <div className="text-xs text-[#666666]">
                  Signed in as{" "}
                  <span className="font-medium text-[#1e1e1e]">
                    {session.data.user?.email || session.data.user?.name || "user"}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => signOut()}
                  className="text-xs font-medium text-[#666666] hover:text-[#1e1e1e]"
                >
                  Sign out
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={onDeploy}
              disabled={submitting}
              className={cx(
                "inline-flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-[#1e1e1e] px-4 text-sm font-semibold text-white transition shadow-sm hover:bg-[#333333]",
                submitting ? "opacity-70 cursor-not-allowed" : ""
              )}
            >
              <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M13 2 3 14h8l-1 8 11-14h-8l0-6Z" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              {submitting ? "Creating deployment..." : "Deploy OpenClaw"}
            </button>

            {error ? (
              <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-xs text-red-700">
                {error}
              </div>
            ) : null}

            <div className="text-center text-sm text-[#666666]">
              <span className="text-[#666666]">Connect Telegram to continue.</span>{" "}
              <span className="font-semibold text-[#1e1e1e]">
                Limited cloud servers — only {serverCapacityLeft} left
              </span>
            </div>
          </div>
        </div>

        <section id="comparison" className="oc-section-divider w-full">
          <SectionHeader
            badge="Comparison"
            headingMain="Traditional Method vs "
            headingEmphasis="SimpleClaw"
            subheading="See how we save you time."
          />
          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2">
            <div className="rounded-2xl bg-white border border-black/[0.08] p-6 shadow-sm">
              <h3 className="text-lg font-semibold text-[#1e1e1e]">Traditional</h3>
              <ul className="mt-4 space-y-2 text-sm text-[#666666]">
                {[
                  ["Purchasing local virtual machine", "15 min"],
                  ["Creating SSH keys and storing securely", "10 min"],
                  ["Connecting to the server via SSH", "5 min"],
                  ["Installing Node.js and NPM", "5 min"],
                  ["Installing OpenClaw", "7 min"],
                  ["Setting up OpenClaw", "10 min"],
                  ["Connecting to AI provider", "4 min"],
                  ["Pairing with Telegram", "4 min"],
                ].map(([task, time]) => (
                  <li key={task} className="flex justify-between">
                    <span>{task}</span>
                    <span className="text-[#666666]">{time}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-4 flex justify-between border-t border-black/10 pt-4 font-semibold text-[#1e1e1e]">
                <span>Total</span>
                <span>60 min</span>
              </div>
              <p className="mt-3 text-xs text-[#666666]">
                If you&apos;re non-technical, multiply these <span className="text-red-600">times by 10</span> — you have to learn each step before doing.
              </p>
            </div>
            <div className="rounded-2xl bg-white border border-black/[0.08] p-6 shadow-sm">
              <h3 className="text-lg font-semibold text-[#1e1e1e]">SimpleClaw</h3>
              <div className="mt-4 text-5xl font-bold text-[#1e1e1e]">&lt;1 min</div>
              <p className="mt-4 text-sm text-[#666666] leading-relaxed">
                Pick a model, connect Telegram, deploy — done under 1 minute.
              </p>
              <p className="mt-2 text-sm text-[#666666] leading-relaxed">
                Servers, SSH and OpenClaw Environment are already set up, waiting to get assigned. Simple, secure and fast connection to your bot.
              </p>
            </div>
          </div>
        </section>

        <section id="steps" className="oc-section-divider w-full">
          <SectionHeader
            badge="How it works"
            headingMain="Three steps. Under a "
            headingEmphasis="minute."
            subheading="No servers to configure. No DevOps required."
          />
          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
            {[
              { num: 1, title: "Choose your agent template", desc: "Pick from curated presets — research, support, lead gen — or start blank." },
              { num: 2, title: "Connect a messaging channel", desc: "Link Telegram, Discord, or WhatsApp. Scan a QR code — done." },
              { num: 3, title: "Click Deploy", desc: "Your agent launches in under 60 seconds. Start chatting immediately." },
            ].map((s) => (
              <div key={s.num} className="rounded-2xl bg-white border border-black/[0.08] p-6 transition hover:border-black/15 hover:shadow-md shadow-sm">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#f3f4f6] text-[#1e1e1e] font-bold text-lg">{s.num}</div>
                <div className="mt-4 text-base font-semibold text-[#1e1e1e]">{s.title}</div>
                <div className="mt-2 text-sm text-[#666666] leading-relaxed">{s.desc}</div>
              </div>
            ))}
          </div>
        </section>

        <section id="pricing" className="oc-section-divider w-full">
          <SectionHeader
            badge="Plans"
            headingMain="Flexible Plans For "
            headingEmphasis="Everyone"
            subheading="Simple plans — upgrade when you're ready."
          />

          <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-3">
            {[
              { name: "Starter", price: "$49", note: "Try it out" },
              { name: "Pro", price: "$99", note: "For small teams", highlight: true },
              { name: "Business", price: "$199", note: "For scale" },
            ].map((p) => {
              const isHighlight = (p as { highlight?: boolean }).highlight;
              return (
                <div
                  key={p.name}
                  className={cx(
                    "relative rounded-2xl border p-6 transition shadow-sm",
                    isHighlight
                      ? "border-black/20 bg-white"
                      : "border-black/10 bg-white hover:border-black/20"
                  )}
                >
                  {isHighlight && (
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full border border-black/20 bg-[#1e1e1e] px-3 py-0.5 text-[10px] font-medium uppercase tracking-wider text-white">
                      Recommended
                    </div>
                  )}
                  <div className="text-base font-semibold text-[#1e1e1e]">{p.name}</div>
                  <div className="mt-3 text-3xl font-semibold tracking-tight text-[#1e1e1e]">
                    {p.price}
                    <span className="ml-1 text-sm font-medium text-[#666666]">/mo</span>
                  </div>
                  <div className="mt-2 text-sm text-[#666666]">{p.note}</div>
                  <a
                    href="/signup"
                    className={cx(
                      "mt-5 inline-flex h-10 w-full items-center justify-center rounded-xl border px-4 text-sm font-semibold transition",
                      isHighlight
                        ? "border-[#1e1e1e] bg-[#1e1e1e] text-white hover:bg-[#333333]"
                        : "border-black/15 bg-[#f8fafc] text-[#1e1e1e] hover:bg-white hover:border-black/20"
                    )}
                  >
                    {isHighlight ? "Choose Plan" : "Get started"}
                  </a>
                </div>
              );
            })}
          </div>
        </section>

        <section id="what-openclaw-does" className="oc-section-divider w-full">
          <SectionHeader
            badge="Benefits"
            headingMain="What can OpenClaw do for "
            headingEmphasis="you?"
            subheading="One assistant, thousands of use cases."
          />
          <div className="mt-10 flex flex-wrap justify-center gap-3">
            {[
              "Read & summarize email", "Draft replies and follow-ups", "Organize your inbox",
              "Translate messages in real time", "Screen cold outreach", "Compare insurance quotes",
              "Manage subscriptions", "Find coupons", "Find best prices online", "Find discount codes",
              "Price-drop alerts", "Remind you of deadlines", "Plan your week", "Set and track goals",
              "Find recipes from ingredients", "Draft social posts", "Write contracts and NDAs",
              "Monitor news and alerts", "Draft job descriptions", "Negotiate refunds", "Book travel and hotels",
              "Research competitors", "Run standup meetings", "Take notes",
            ].map((label) => (
              <span
                key={label}
                className="inline-flex items-center rounded-xl bg-white border border-black/10 px-4 py-2.5 text-sm text-[#1e1e1e] transition hover:border-black/20 hover:bg-[#f8fafc] shadow-sm"
              >
                {label}
              </span>
            ))}
          </div>
          <p className="mt-6 text-center text-xs text-[#666666]">
            PS. You can add as many use cases as you want via natural language.
          </p>
        </section>

        <section id="faq" className="oc-section-divider w-full">
          <SectionHeader
            badge="FAQ"
            headingMain="Frequently Asked "
            headingEmphasis="Questions"
            subheading="Quick answers to common questions."
          />

          <div className="mt-10 space-y-2">
            {[
              { q: "Do I need a credit card to try it?", a: "No — you can sign up and explore first." },
              { q: "Can I bring my own model keys?", a: "Not yet in this UI, but we can add it." },
              { q: "What channels are supported?", a: "Telegram today; Discord/WhatsApp are planned." },
            ].map((item, idx) => (
              <FaqAccordionItem
                key={item.q}
                question={item.q}
                answer={item.a}
                isOpen={openFaqIndex === idx}
                onToggle={() => setOpenFaqIndex(openFaqIndex === idx ? -1 : idx)}
              />
            ))}
          </div>
        </section>

        <section id="cta" className="oc-section-divider w-full">
          <div className="rounded-2xl bg-white border border-black/[0.08] p-12 md:p-16 text-center shadow-sm">
            <SectionHeader
              badge="Get started"
              headingMain="Ready to automate your "
              headingEmphasis="workflows?"
              subheading="Deploy your first AI agent in under 60 seconds."
            />
            <Link
              href="/"
              className="mt-6 inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-[#1e1e1e] px-6 text-sm font-semibold text-white transition hover:bg-[#333333] shadow-sm"
            >
              Deploy your agent
              <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
              </svg>
            </Link>
            <p className="mt-6 text-sm text-[#666666]">
              Need a custom agent workflow? <a href="#support" className="text-[#1e1e1e] font-medium hover:underline">Talk to us — we&apos;ll build it for you</a> →
            </p>
          </div>
        </section>

        <div id="support" className="mt-16 text-center text-xs text-[#666666]">
          Built to be automated end-to-end: Stripe checkout → deploy on VM → bot goes
          live.
        </div>
      </div>
    </div>
  );
}
