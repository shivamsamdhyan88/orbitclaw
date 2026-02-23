"use client";

import { Suspense } from "react";
import { signIn } from "next-auth/react";
import { useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";

function LoginContent() {
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get("callbackUrl") || "/app";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [signupEnabled, setSignupEnabled] = useState(true);
  const [resetPasswordEnabled, setResetPasswordEnabled] = useState(true);

  useEffect(() => {
    fetch("/api/site-settings")
      .then((r) => r.json())
      .then((d: { signupEnabled?: boolean; resetPasswordEnabled?: boolean }) => {
        setSignupEnabled(d.signupEnabled !== false);
        setResetPasswordEnabled(d.resetPasswordEnabled !== false);
      })
      .catch(() => {});
  }, []);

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
    <div className="min-h-screen bg-[#0f1419] text-white">
      <div className="mx-auto w-full max-w-md px-5 py-16">
        <div className="rounded-2xl oc-card-outline bg-transparent p-6">
          <div className="text-lg font-semibold tracking-tight">Welcome back</div>
          <div className="mt-1 text-xs text-white/55">
            Sign in to manage your bot and billing.
          </div>

          <form className="mt-6 space-y-4" onSubmit={onSubmit}>
            <label className="block">
              <div className="text-xs font-medium text-white/75">Email</div>
              <input
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                type="email"
                className="mt-2 h-11 w-full rounded-xl bg-white/[0.06] px-4 text-sm text-white outline-none focus:ring-2 focus:ring-emerald-500/50"
                autoComplete="username"
              />
            </label>
            <label className="block">
              <div className="text-xs font-medium text-white/75">Password</div>
              <input
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                type="password"
                className="mt-2 h-11 w-full rounded-xl bg-white/[0.06] px-4 text-sm text-white outline-none focus:ring-2 focus:ring-emerald-500/50"
                autoComplete="current-password"
              />
            </label>

            {error ? (
              <div className="rounded-xl bg-red-500/15 px-4 py-3 text-xs text-red-200">
                <div>{error}</div>
                {signupEnabled && (
                  <div className="mt-2 text-red-200/80">
                    Don&apos;t have an account?{" "}
                    <Link href="/signup" className="underline hover:text-red-100">
                      Create one
                    </Link>
                  </div>
                )}
              </div>
            ) : null}

            <button
              disabled={submitting}
              className="inline-flex h-11 w-full items-center justify-center rounded-xl bg-emerald-500 px-4 text-sm font-semibold text-white transition hover:bg-emerald-400 disabled:opacity-70 shadow-lg shadow-emerald-500/25"
            >
              {submitting ? "Signing in..." : "Sign in"}
            </button>
          </form>

          <div className="mt-4 space-y-2 text-[11px] text-white/40">
            {signupEnabled && (
              <div>
                Don’t have an account?{" "}
                <Link className="text-white/70 hover:text-white underline" href="/signup">
                  Create one
                </Link>
                .
              </div>
            )}
            {resetPasswordEnabled && (
              <div>
                <Link className="text-white/70 hover:text-white underline" href="/reset-password">
                  Forgot password?
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#0f1419] text-white flex items-center justify-center">Loading...</div>}>
      <LoginContent />
    </Suspense>
  );
}
