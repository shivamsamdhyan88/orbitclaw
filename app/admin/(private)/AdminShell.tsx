"use client";

import { useEffect, useState } from "react";
import { AdminNav } from "./AdminNav";
import { UserMenu } from "./UserMenu";
import { AdminThemeProvider } from "./AdminThemeContext";

const STORAGE_KEY = "admin-dark-mode";

export function AdminShell({
  basePath,
  email,
  children,
}: {
  basePath: string;
  email: string;
  children: React.ReactNode;
}) {
  const [darkMode, setDarkMode] = useState(true);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    setDarkMode(stored === null ? true : stored === "1");
    setMounted(true);
  }, []);

  useEffect(() => {
    function onThemeChange(e: CustomEvent<boolean>) {
      setDarkMode(e.detail);
    }
    window.addEventListener("admin-theme-change", onThemeChange as EventListener);
    return () => window.removeEventListener("admin-theme-change", onThemeChange as EventListener);
  }, []);

  if (!mounted) {
    return (
      <div className="admin-panel-root min-h-screen bg-[#1b1c20] text-white">
        <header className="border-b border-white/5 bg-[#141418]">
          <div className="mx-auto flex w-full max-w-7xl items-center justify-between px-4 py-3">
            <AdminNav basePath={basePath} darkMode={darkMode} />
            <UserMenu basePath={basePath} email={email} darkMode={darkMode} />
          </div>
        </header>
        <main className="mx-auto w-full max-w-7xl px-4 py-4">
          <AdminThemeProvider darkMode={true}>{children}</AdminThemeProvider>
        </main>
      </div>
    );
  }

  const isDark = darkMode;
  const rootClass = isDark
    ? "min-h-screen bg-[#1b1c20] text-white"
    : "min-h-screen bg-white text-[#333333]";
  const headerClass = isDark
    ? "border-b border-white/5 bg-[#141418]"
    : "border-b border-gray-200 bg-[#f8f8f8]";

  return (
    <div className={`admin-panel-root ${rootClass} ${!isDark ? "admin-light-mode" : ""}`}>
      <header className={headerClass}>
        <div className="mx-auto flex w-full max-w-7xl items-center justify-between px-4 py-3">
          <AdminNav basePath={basePath} darkMode={darkMode} />
          <UserMenu basePath={basePath} email={email} darkMode={darkMode} />
        </div>
      </header>
      <main className="mx-auto w-full max-w-7xl px-4 py-4">
        <AdminThemeProvider darkMode={isDark}>{children}</AdminThemeProvider>
      </main>
    </div>
  );
}
