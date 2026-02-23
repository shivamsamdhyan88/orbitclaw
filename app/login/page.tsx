"use client";

import { Suspense } from "react";
import { signIn } from "next-auth/react";
import { useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";

function LoginContent() {
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get("callbackUrl") || "/";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [signupEnabled, setSignupEnabled] = useState(true);
  const [resetPasswordEnabled, setResetPasswordEnabled] = useState(true);
  const [googleSignInEnabled, setGoogleSignInEnabled] = useState(false);
  const [websiteName, setWebsiteName] = useState("OrbitClaw");
  const [logoUrl, setLogoUrl] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/site-settings")
      .then((r) => r.json())
      .then((d: {
        signupEnabled?: boolean;
        resetPasswordEnabled?: boolean;
        googleSignInEnabled?: boolean;
        websiteName?: string;
        logoUrl?: string | null;
      }) => {
        setSignupEnabled(d.signupEnabled !== false);
        setResetPasswordEnabled(d.resetPasswordEnabled !== false);
        setGoogleSignInEnabled(d.googleSignInEnabled === true);
        setWebsiteName(d.websiteName || "OrbitClaw");
        setLogoUrl(d.logoUrl ?? null);
      })
      .catch(() => {});
  }, []);

  async function onGoogleSignIn() {
    setError(null);
    await signIn("google", { callbackUrl });
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await signIn("credentials", {
        email,
        password,
        callbackUrl,
        redirect: false,
      });
      if (!res?.ok) {
        throw new Error("Invalid email or password.");
      }
      window.location.href = res.url || callbackUrl;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Login failed.");
    } finally {
      setSubmitting(false);
    }
  }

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

      {/* Right: Login Form */}
      <div className="lg:w-[58%] min-h-screen flex flex-col justify-center px-6 py-12 lg:px-16 lg:py-16 bg-white">
        <div className="w-full max-w-md mx-auto">
          <h2 className="text-2xl lg:text-3xl font-bold tracking-tight text-[#1e1e1e]">
            Welcome back
          </h2>
          <p className="mt-2 text-sm text-[#666666]">
            Sign in to manage your AI agents
          </p>

          <div className="mt-8 space-y-4">
            {googleSignInEnabled && (
              <button
                type="button"
                onClick={onGoogleSignIn}
                className="group inline-flex h-12 w-full items-center justify-center gap-3 rounded-xl bg-white border border-black/10 px-4 text-sm font-medium text-[#1e1e1e] transition hover:bg-[#f8fafc] hover:border-black/20 shadow-sm"
              >
                <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true">
                  <path fill="#4285F4" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
                  <path fill="#34A853" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
                  <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
                  <path fill="#EA4335" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
                </svg>
                Continue with Google
              </button>
            )}

            {googleSignInEnabled && (
              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-black/10" />
                </div>
                <div className="relative flex justify-center text-xs">
                  <span className="bg-white px-3 text-[#666666]">or sign in with email</span>
                </div>
              </div>
            )}

            <form className="space-y-4" onSubmit={onSubmit}>
              <label className="block">
                <div className="text-xs font-medium text-[#666666] mb-1.5">Email address</div>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-[#999999]">
                    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                    </svg>
                  </span>
                  <input
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    type="email"
                    placeholder="you@example.com"
                    className="h-12 w-full rounded-xl bg-[#f8fafc] border border-black/10 pl-11 pr-4 text-sm text-[#1e1e1e] placeholder:text-[#999999] outline-none focus:ring-2 focus:ring-black/20 focus:border-black/20"
                    autoComplete="username"
                  />
                </div>
              </label>
              <label className="block">
                <div className="flex items-center justify-between text-xs font-medium text-[#666666] mb-1.5">
                  <span>Password</span>
                  {resetPasswordEnabled && (
                    <Link href="/reset-password" className="text-[#1e1e1e] hover:underline">
                      Forgot password?
                    </Link>
                  )}
                </div>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-[#999999]">
                    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                    </svg>
                  </span>
                  <input
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    type="password"
                    className="h-12 w-full rounded-xl bg-[#f8fafc] border border-black/10 pl-11 pr-4 text-sm text-[#1e1e1e] outline-none focus:ring-2 focus:ring-black/20 focus:border-black/20"
                    autoComplete="current-password"
                  />
                </div>
              </label>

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
                {submitting ? "Signing in..." : "Sign in"}
                <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                </svg>
              </button>
            </form>

            {signupEnabled && (
              <p className="mt-6 text-sm text-[#666666]">
                Don&apos;t have an account?{" "}
                <Link href="/signup" className="font-medium text-[#1e1e1e] hover:underline">
                  Create one free
                </Link>
              </p>
            )}
          </div>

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

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-white flex items-center justify-center">Loading...</div>}>
      <LoginContent />
    </Suspense>
  );
}
