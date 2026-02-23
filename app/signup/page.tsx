"use client";

import { signIn } from "next-auth/react";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";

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

  useEffect(() => {
    fetch("/api/site-settings")
      .then((r) => r.json())
      .then((d: { signupEnabled?: boolean; termsEnabled?: boolean; termsText?: string }) => {
        setSignupEnabled(d.signupEnabled !== false);
        setTermsEnabled(!!d.termsEnabled);
        setTermsText((d.termsText as string) ?? "");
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
        callbackUrl: "/app",
        redirect: false,
      });
      if (!login?.ok) throw new Error("Account created, but sign-in failed.");
      window.location.href = login.url || "/app";
    } catch (e) {
      setError(e instanceof Error ? e.message : "Signup failed.");
    } finally {
      setSubmitting(false);
    }
  }

  if (!signupEnabled) return null;

  return (
    <div className="min-h-screen bg-[#0f1419] text-white">
      <div className="mx-auto w-full max-w-md px-5 py-16">
        <div className="rounded-2xl oc-card-outline bg-transparent p-6">
          <div className="text-lg font-semibold tracking-tight">Create account</div>
          <div className="mt-1 text-xs text-white/55">
            Create an account with email and password.
          </div>

          <form className="mt-6 space-y-4" onSubmit={onSubmit}>
            <label className="block">
              <div className="text-xs font-medium text-white/75">Name</div>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                type="text"
                className="mt-2 h-11 w-full rounded-xl bg-white/[0.06] px-4 text-sm text-white outline-none focus:ring-2 focus:ring-emerald-500/50"
                autoComplete="name"
                placeholder="Your name"
              />
            </label>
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
                autoComplete="new-password"
              />
            </label>
            <label className="block">
              <div className="text-xs font-medium text-white/75">Confirm password</div>
              <input
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                type="password"
                className="mt-2 h-11 w-full rounded-xl bg-white/[0.06] px-4 text-sm text-white outline-none focus:ring-2 focus:ring-emerald-500/50"
                autoComplete="new-password"
              />
            </label>

            {termsEnabled && (
              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={termsAccepted}
                  onChange={(e) => setTermsAccepted(e.target.checked)}
                  className="mt-1 rounded border-white/20"
                />
                <span className="text-xs text-white/75">
                  {termsText?.startsWith("http") ? (
                    <>
                      I agree to the{" "}
                      <a href={termsText} target="_blank" rel="noopener noreferrer" className="text-white underline">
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
              <div className="rounded-xl bg-red-500/15 px-4 py-3 text-xs text-red-200">
                {error}
              </div>
            ) : null}

            <button
              disabled={submitting}
              className="inline-flex h-11 w-full items-center justify-center rounded-xl bg-emerald-500 px-4 text-sm font-semibold text-white transition hover:bg-emerald-400 disabled:opacity-70 shadow-lg shadow-emerald-500/25"
            >
              {submitting ? "Creating..." : "Create account"}
            </button>
          </form>

          <div className="mt-4 text-[11px] text-white/40">
            Already have an account?{" "}
            <a className="text-white/70 hover:text-white underline" href="/login">
              Sign in
            </a>
            .
          </div>
        </div>
      </div>
    </div>
  );
}

