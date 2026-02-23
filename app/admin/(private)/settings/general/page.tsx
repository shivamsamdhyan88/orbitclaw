"use client";

import { useEffect, useState, useRef } from "react";

export default function AdminSettingsGeneralPage() {
  const [logoUrl, setLogoUrl] = useState("");
  const [faviconUrl, setFaviconUrl] = useState("");
  const [websiteName, setWebsiteName] = useState("ClawDeploy");
  const [signupEnabled, setSignupEnabled] = useState(true);
  const [resetPasswordEnabled, setResetPasswordEnabled] = useState(true);
  const [termsEnabled, setTermsEnabled] = useState(false);
  const [termsText, setTermsText] = useState("");
  const [customHeader, setCustomHeader] = useState("");
  const [customFooter, setCustomFooter] = useState("");
  const [customSitemap, setCustomSitemap] = useState("");
  const [customRobots, setCustomRobots] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const logoInputRef = useRef<HTMLInputElement>(null);
  const faviconInputRef = useRef<HTMLInputElement>(null);
  const sitemapInputRef = useRef<HTMLInputElement>(null);
  const robotsInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    (async () => {
      const res = await fetch("/api/admin/settings", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json().catch(() => null)) as Record<string, unknown> | null;
      if (!data) return;
      setLogoUrl((data.logoUrl as string) ?? "");
      setFaviconUrl((data.faviconUrl as string) ?? "");
      setWebsiteName((data.websiteName as string) ?? "ClawDeploy");
      setSignupEnabled(!!data.signupEnabled);
      setResetPasswordEnabled(!!data.resetPasswordEnabled);
      setTermsEnabled(!!data.termsEnabled);
      setTermsText((data.termsText as string) ?? "");
      setCustomHeader((data.customHeader as string) ?? "");
      setCustomFooter((data.customFooter as string) ?? "");
      setCustomSitemap((data.customSitemap as string) ?? "");
      setCustomRobots((data.customRobots as string) ?? "");
    })();
  }, []);

  async function uploadFile(type: "logo" | "favicon", e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("type", type);
      const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
      if (!res.ok) throw new Error("Upload failed");
      const data = (await res.json()) as { url?: string };
      if (type === "logo") setLogoUrl(data.url ?? "");
      else setFaviconUrl(data.url ?? "");
    } catch {
      setError("Upload failed");
    }
    e.target.value = "";
  }

  async function uploadTextFile(
    type: "sitemap" | "robots",
    e: React.ChangeEvent<HTMLInputElement>
  ) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    const reader = new FileReader();
    reader.onload = async () => {
      const content = String(reader.result ?? "");
      if (type === "sitemap") setCustomSitemap(content);
      else setCustomRobots(content);
      setSubmitting(true);
      try {
        const res = await fetch("/api/admin/settings", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(
            type === "sitemap"
              ? { customSitemap: content || null }
              : { customRobots: content || null }
          ),
        });
        if (!res.ok) throw new Error("Failed to save");
        setMessage(`${type === "sitemap" ? "Sitemap" : "Robots"} saved.`);
      } catch {
        setError("Upload failed.");
      } finally {
        setSubmitting(false);
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  }

  async function onSave(e: React.FormEvent) {
    e.preventDefault();
    setMessage(null);
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          logoUrl: logoUrl || null,
          faviconUrl: faviconUrl || null,
          websiteName,
          signupEnabled,
          resetPasswordEnabled,
          termsEnabled,
          termsText: termsText || null,
          customHeader: customHeader || null,
          customFooter: customFooter || null,
          customSitemap: customSitemap || null,
          customRobots: customRobots || null,
        }),
      });
      if (!res.ok) throw new Error("Failed to save");
      setMessage("Settings saved.");
    } catch {
      setError("Failed to save settings.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <form onSubmit={onSave}>
        <div className="admin-card p-6">
          <div className="text-sm font-semibold text-white/90 mb-4">General</div>
          <div className="text-xs text-white/55 mb-6">Site branding, features, and custom code.</div>

          <div className="space-y-5">
            <div>
              <div className="text-xs font-medium text-[#878ea0] mb-2">Logo (header & after login)</div>
              <input type="file" ref={logoInputRef} className="hidden" accept="image/*" onChange={(e) => uploadFile("logo", e)} />
              <div className="flex items-center gap-3">
                {logoUrl ? (
                  <img src={logoUrl} alt="Logo" className="h-12 object-contain rounded-lg bg-white/5 p-2" />
                ) : (
                  <div className="h-12 w-24 rounded-lg bg-white/5 flex items-center justify-center text-[10px] text-white/40">No logo</div>
                )}
                <button type="button" onClick={() => logoInputRef.current?.click()} className="admin-btn">
                  Choose File
                </button>
              </div>
            </div>

            <div>
              <div className="text-xs font-medium text-[#878ea0] mb-2">Favicon</div>
              <input type="file" ref={faviconInputRef} className="hidden" accept="image/*,.ico" onChange={(e) => uploadFile("favicon", e)} />
              <div className="flex items-center gap-3">
                {faviconUrl ? (
                  <img src={faviconUrl} alt="Favicon" className="h-8 w-8 object-contain rounded bg-white/5 p-1" />
                ) : (
                  <div className="h-8 w-8 rounded bg-white/5 flex items-center justify-center text-[10px] text-white/40">—</div>
                )}
                <button type="button" onClick={() => faviconInputRef.current?.click()} className="admin-btn">
                  Choose File
                </button>
              </div>
            </div>

            <label className="block">
              <div className="text-xs font-medium text-[#878ea0] mb-2">Panel name</div>
              <input
                value={websiteName}
                onChange={(e) => setWebsiteName(e.target.value)}
                className="admin-input"
              />
            </label>

            <div className="border-t border-white/10 pt-5">
              <div className="text-xs font-medium text-[#878ea0] mb-2">Features</div>
              <div className="space-y-2">
                <label className="flex items-center gap-3 cursor-pointer">
                  <input type="checkbox" checked={signupEnabled} onChange={(e) => setSignupEnabled(e.target.checked)} className="rounded border-white/20" />
                  <span className="text-xs text-white/80">Signup page enabled</span>
                </label>
                <label className="flex items-center gap-3 cursor-pointer">
                  <input type="checkbox" checked={resetPasswordEnabled} onChange={(e) => setResetPasswordEnabled(e.target.checked)} className="rounded border-white/20" />
                  <span className="text-xs text-white/80">Reset password enabled</span>
                </label>
                <label className="flex items-center gap-3 cursor-pointer">
                  <input type="checkbox" checked={termsEnabled} onChange={(e) => setTermsEnabled(e.target.checked)} className="rounded border-white/20" />
                  <span className="text-xs text-white/80">Terms checkbox enabled (show on signup)</span>
                </label>
                {termsEnabled && (
                  <label className="block mt-2">
                    <div className="text-xs font-medium text-[#878ea0] mb-2">Terms text / URL</div>
                    <textarea value={termsText} onChange={(e) => setTermsText(e.target.value)} rows={3} placeholder="Terms of service text or URL" className="admin-input" />
                  </label>
                )}
              </div>
            </div>

            <div className="border-t border-white/10 pt-5">
              <div className="text-xs font-medium text-[#878ea0] mb-2">Custom header code (HTML/JS)</div>
              <textarea value={customHeader} onChange={(e) => setCustomHeader(e.target.value)} rows={4} placeholder="<script>...</script>" className="admin-input font-mono" />
            </div>

            <div>
              <div className="text-xs font-medium text-[#878ea0] mb-2">Custom footer code (HTML/JS)</div>
              <textarea value={customFooter} onChange={(e) => setCustomFooter(e.target.value)} rows={4} placeholder="<script>...</script>" className="admin-input font-mono" />
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <div>
                <div className="text-xs font-medium text-[#878ea0] mb-2">Custom sitemap.xml</div>
                <input type="file" ref={sitemapInputRef} className="hidden" accept=".xml,text/xml" onChange={(e) => uploadTextFile("sitemap", e)} />
                <button type="button" onClick={() => sitemapInputRef.current?.click()} disabled={submitting} className="admin-btn">
                  Upload .xml file
                </button>
                {customSitemap && <span className="ml-2 text-[11px] text-emerald-500">✓</span>}
              </div>
              <div>
                <div className="text-xs font-medium text-[#878ea0] mb-2">Custom robots.txt</div>
                <input type="file" ref={robotsInputRef} className="hidden" accept=".txt,text/plain" onChange={(e) => uploadTextFile("robots", e)} />
                <button type="button" onClick={() => robotsInputRef.current?.click()} disabled={submitting} className="admin-btn">
                  Upload .txt file
                </button>
                {customRobots && <span className="ml-2 text-[11px] text-emerald-500">✓</span>}
              </div>
            </div>
          </div>

          {message && <div className="mt-2 rounded border border-emerald-500/20 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-100">{message}</div>}
          {error && <div className="mt-2 rounded border border-red-500/20 bg-red-500/10 px-4 py-3 text-xs text-red-200">{error}</div>}

          <div className="mt-6 pt-6 border-t border-white/10">
            <button type="submit" disabled={submitting} className="admin-btn-primary">
              {submitting ? "Saving..." : "Save changes"}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
