import Link from "next/link";

function LogoMark() {
  return (
    <span className="grid h-8 w-8 place-items-center rounded-xl bg-gradient-to-b from-orange-400 to-orange-600 text-[13px] font-black text-black shadow-[0_0_0_1px_rgba(255,255,255,0.18)_inset]">
      M
    </span>
  );
}

function Header() {
  return (
    <header className="sticky top-0 z-50 bg-[#0f1419]/80 backdrop-blur">
      <div className="mx-auto flex w-full max-w-6xl items-center gap-4 px-5 py-4">
        <Link href="/" className="flex items-center gap-2">
          <LogoMark />
          <div className="text-sm font-semibold tracking-tight text-white/85">
            StartClaw
          </div>
        </Link>

        <nav className="hidden flex-1 items-center justify-center gap-8 text-xs font-medium text-white/55 md:flex">
          <Link href="/#features" className="transition hover:text-white/85">
            Features
          </Link>
          <Link href="/#pricing" className="transition hover:text-white/85">
            Pricing
          </Link>
          <Link href="/#faq" className="transition hover:text-white/85">
            FAQ
          </Link>
          <Link href="/marketplace" className="text-white/85">
            Marketplace
          </Link>
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <Link
            href="/login"
            className="inline-flex h-9 items-center justify-center rounded-xl bg-white/[0.05] px-4 text-xs font-medium text-white/75 transition hover:bg-white/[0.08] hover:text-white"
          >
            Log in
          </Link>
          <Link
            href="/signup"
            className="inline-flex h-9 items-center justify-center rounded-xl bg-emerald-500 px-4 text-xs font-semibold text-white transition hover:bg-emerald-400 shadow-lg shadow-emerald-500/20"
          >
            Sign up
          </Link>
        </div>
      </div>
    </header>
  );
}

function Card({
  title,
  description,
  pill,
}: {
  title: string;
  description: string;
  pill?: string;
}) {
  return (
    <div className="rounded-2xl bg-white/[0.03] p-6 shadow-lg shadow-black/10 transition hover:bg-white/[0.05]">
      <div className="flex items-start justify-between gap-4">
        <div className="text-sm font-semibold text-white/85">{title}</div>
        {pill ? (
          <span className="rounded-full bg-white/[0.08] px-2 py-1 text-[10px] font-semibold text-white/60">
            {pill}
          </span>
        ) : null}
      </div>
      <div className="mt-2 text-sm text-white/55">{description}</div>
      <button
        type="button"
        className="mt-5 inline-flex h-10 w-full items-center justify-center rounded-xl bg-emerald-500/20 px-4 text-sm font-semibold text-emerald-300 transition hover:bg-emerald-500/30"
      >
        View details
      </button>
    </div>
  );
}

export default function MarketplaceLandingPage() {
  return (
    <div className="min-h-screen bg-[#0f1419] text-white">
      <div className="pointer-events-none fixed inset-0 -z-10">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(255,255,255,0.07),transparent_60%)]" />
        <div className="absolute left-1/2 top-[-240px] h-[620px] w-[980px] -translate-x-1/2 rounded-full bg-[radial-gradient(circle_at_center,rgba(120,119,198,0.20),transparent_60%)] blur-3xl" />
        <div className="absolute right-[-180px] top-[100px] h-[520px] w-[520px] rounded-full bg-[radial-gradient(circle_at_center,rgba(56,189,248,0.12),transparent_60%)] blur-3xl" />
      </div>

      <Header />

      <main className="mx-auto w-full max-w-6xl px-5 pb-20 pt-10">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <h1 className="text-4xl font-semibold tracking-tight text-white/92 md:text-5xl">
              Marketplace
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-white/60 md:text-base">
              Browse prebuilt AI employees, templates, and add-ons. Deploy in minutes
              and manage everything from your dashboard.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/app"
              className="inline-flex h-10 items-center justify-center rounded-xl bg-white/[0.05] px-4 text-sm font-semibold text-white/75 transition hover:bg-white/[0.08] hover:text-white"
            >
              Go to dashboard
            </Link>
            <Link
              href="/signup"
              className="inline-flex h-10 items-center justify-center rounded-xl bg-emerald-500 px-4 text-sm font-semibold text-white transition hover:bg-emerald-400 shadow-lg shadow-emerald-500/20"
            >
              Create account
            </Link>
          </div>
        </div>

        <div className="mt-8">
          <div className="relative">
            <div className="pointer-events-none absolute inset-y-0 left-4 flex items-center text-white/35">
              <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className="h-4 w-4">
                <path
                  d="M10.5 18.5a8 8 0 1 1 0-16 8 8 0 0 1 0 16Z"
                  stroke="currentColor"
                  strokeWidth="1.6"
                />
                <path
                  d="M17 17l4.5 4.5"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                />
              </svg>
            </div>
            <input
              placeholder="Search agents, templates, integrations..."
              className="h-11 w-full rounded-xl bg-white/[0.06] pl-11 pr-4 text-sm text-white/85 placeholder:text-white/30 outline-none focus:ring-2 focus:ring-emerald-500/50"
            />
          </div>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-3">
          <Card
            title="Support Agent"
            description="Answer customer questions, triage tickets, and escalate complex cases."
            pill="Popular"
          />
          <Card
            title="Sales SDR"
            description="Qualify inbound leads, book meetings, and follow up automatically."
            pill="New"
          />
          <Card
            title="Ops Monitor"
            description="Watch key metrics, alert on anomalies, and summarize incidents."
            pill="Template"
          />
          <Card
            title="Content Writer"
            description="Generate drafts, repurpose content, and keep brand voice consistent."
          />
          <Card
            title="Recruiter"
            description="Screen candidates, schedule interviews, and keep pipeline organized."
            pill="Coming soon"
          />
          <Card
            title="Finance Assistant"
            description="Invoice follow-ups, basic reporting, and reminders for renewals."
            pill="Coming soon"
          />
        </div>

        <div className="mt-12 rounded-2xl bg-white/[0.03] p-6 shadow-lg shadow-black/10 md:p-8">
          <div className="text-lg font-semibold tracking-tight text-white/90">
            Want to publish your own agent?
          </div>
          <div className="mt-2 text-sm text-white/55">
            We can add “My Listings” + publishing flows next, including pricing and
            approvals.
          </div>
          <div className="mt-5 flex flex-wrap gap-2">
            <Link
              href="/app/marketplace/listings"
              className="inline-flex h-10 items-center justify-center rounded-xl bg-white/[0.05] px-4 text-sm font-semibold text-white/75 transition hover:bg-white/[0.08] hover:text-white"
            >
              Manage listings (dashboard)
            </Link>
            <Link
              href="/#support"
              className="inline-flex h-10 items-center justify-center rounded-xl bg-emerald-500 px-4 text-sm font-semibold text-white transition hover:bg-emerald-400 shadow-lg shadow-emerald-500/20"
            >
              Contact us
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}

