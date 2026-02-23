"use client";

import { signIn } from "next-auth/react";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function SignupPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [signupEnabled, setSignupEnabled] = useState(true);
  const [termsEnabled, setTermsEnabled] = useState(false);
  const [termsText, setTermsText] = useState("");
  const [websiteName, setWebsiteName] = useState("OrbitClaw");
  const [logoUrl, setLogoUrl] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/site-settings")
      .then((r) => r.json())
      .then((d: {
        signupEnabled?: boolean;
        termsEnabled?: boolean;
        termsText?: string;
        websiteName?: string;
        logoUrl?: string | null;
      }) => {
        setSignupEnabled(d.signupEnabled !== false);
        setTermsEnabled(!!d.termsEnabled);
        setTermsText((d.termsText as string) ?? "");
        setWebsiteName(d.websiteName || "OrbitClaw");
        setLogoUrl(d.logoUrl ?? null);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!signupEnabled) router.replace("/login");
  }, [signupEnabled, router]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (password.trim().length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }
    if (termsEnabled && !termsAccepted) {
      setError("You must accept the terms to create an account.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name: name.trim() || undefined, email, password, termsAccepted: termsEnabled ? termsAccepted : true }),
      });
      const data = (await res.json().catch(() => null)) as { error?: string } | null;
      if (!res.ok) throw new Error(data?.error || "Signup failed.");

      const login = await signIn("credentials", {
        email,
        password,
        callbackUrl: "/",
        redirect: false,
      });
      if (!login?.ok) throw new Error("Account created, but sign-in failed.");
      window.location.href = login.url || "/";
    } catch (e) {
      setError(e instanceof Error ? e.message : "Signup failed.");
    } finally {
      setSubmitting(false);
    }
  }

  if (!signupEnabled) return null;

  return (
    <div className="min-h-screen flex flex-col lg:flex-row">
      {/* Left: Promo / Marketing */}
      <div className="lg:w-[42%] lg:min-h-screen bg-[#f8fafc] flex flex-col p-8 lg:p-12">
        <Link href="/" className="inline-flex items-center gap-2.5 mb-12">
          {logoUrl ? (
            <img src={logoUrl} alt={websiteName} className="h-9 w-9 rounded-xl object-contain" />
          ) : (
            <div className="h-9 w-9 rounded-xl bg-[#1e1e1e] flex items-center justify-center">
              <span className="text-white text-sm font-bold">O</span>
            </div>
          )}
          <span className="text-base font-semibold text-[#1e1e1e]">{websiteName}</span>
        </Link>

        <div className="flex-1 flex flex-col justify-center">
          <h1 className="text-3xl lg:text-4xl font-bold tracking-tight text-[#1e1e1e] leading-tight">
            Your AI agents, running 24/7
          </h1>
          <p className="mt-4 text-base text-[#666666] leading-relaxed max-w-sm">
            Deploy and manage AI agents on dedicated cloud servers. Chat via Telegram, automate tasks, browse the web.
          </p>
          <ul className="mt-8 space-y-4">
            {[
              "Dedicated cloud server per agent",
              "Connects to Telegram, Discord, WhatsApp",
              "Credits included — no API keys needed",
            ].map((item) => (
              <li key={item} className="flex items-center gap-3 text-[#1e1e1e]">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-600">
                  <svg className="h-3 w-3" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                  </svg>
                </span>
                <span className="text-sm font-medium">{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <p className="text-xs text-[#999999] mt-8">
          ©{new Date().getFullYear()} {websiteName}. All rights reserved.
        </p>
      </div>

      {/* Right: Signup Form */}
      <div className="lg:w-[58%] min-h-screen flex flex-col justify-center px-6 py-12 lg:px-16 lg:py-16 bg-white">
        <div className="w-full max-w-md mx-auto">
          <h2 className="text-2xl lg:text-3xl font-bold tracking-tight text-[#1e1e1e]">
            Create account
          </h2>
          <p className="mt-2 text-sm text-[#666666]">
            Create an account with email and password.
          </p>

          <form className="mt-8 space-y-4" onSubmit={onSubmit}>
            <label className="block">
              <div className="text-xs font-medium text-[#666666] mb-1.5">Name</div>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                type="text"
                placeholder="Your name"
                className="h-12 w-full rounded-xl bg-[#f8fafc] border border-black/10 px-4 text-sm text-[#1e1e1e] placeholder:text-[#999999] outline-none focus:ring-2 focus:ring-black/20 focus:border-black/20"
                autoComplete="name"
              />
            </label>
            <label className="block">
              <div className="text-xs font-medium text-[#666666] mb-1.5">Email address</div>
              <input
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                type="email"
                placeholder="you@example.com"
                className="h-12 w-full rounded-xl bg-[#f8fafc] border border-black/10 px-4 text-sm text-[#1e1e1e] placeholder:text-[#999999] outline-none focus:ring-2 focus:ring-black/20 focus:border-black/20"
                autoComplete="username"
              />
            </label>
            <label className="block">
              <div className="text-xs font-medium text-[#666666] mb-1.5">Password</div>
              <input
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                type="password"
                className="h-12 w-full rounded-xl bg-[#f8fafc] border border-black/10 px-4 text-sm text-[#1e1e1e] outline-none focus:ring-2 focus:ring-black/20 focus:border-black/20"
                autoComplete="new-password"
              />
            </label>
            <label className="block">
              <div className="text-xs font-medium text-[#666666] mb-1.5">Confirm password</div>
              <input
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                type="password"
                className="h-12 w-full rounded-xl bg-[#f8fafc] border border-black/10 px-4 text-sm text-[#1e1e1e] outline-none focus:ring-2 focus:ring-black/20 focus:border-black/20"
                autoComplete="new-password"
              />
            </label>

            {termsEnabled && (
              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={termsAccepted}
                  onChange={(e) => setTermsAccepted(e.target.checked)}
                  className="mt-1 rounded border-black/20"
                />
                <span className="text-xs text-[#666666]">
                  {termsText?.startsWith("http") ? (
                    <>
                      I agree to the{" "}
                      <a href={termsText} target="_blank" rel="noopener noreferrer" className="text-[#1e1e1e] font-medium underline hover:no-underline">
                        Terms of Service
                      </a>
                      .
                    </>
                  ) : (
                    termsText || "I agree to the Terms of Service and Privacy Policy."
                  )}
                </span>
              </label>
            )}

            {error ? (
              <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-xs text-red-700">
                {error}
              </div>
            ) : null}

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#1e1e1e] px-4 text-sm font-semibold text-white transition hover:bg-[#333333] disabled:opacity-70 shadow-sm"
            >
              {submitting ? "Creating..." : "Create account"}
              <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
              </svg>
            </button>
          </form>

          <p className="mt-6 text-sm text-[#666666]">
            Already have an account?{" "}
            <Link href="/login" className="font-medium text-[#1e1e1e] hover:underline">
              Sign in
            </Link>
          </p>

          <p className="mt-12 text-xs text-[#999999]">
            Need help?{" "}
            <a href="mailto:info@orbitclaw.com" className="text-[#1e1e1e] hover:underline">
              info@orbitclaw.com
            </a>
          </p>
        </div>
      </div>
    </div>
  );
}
