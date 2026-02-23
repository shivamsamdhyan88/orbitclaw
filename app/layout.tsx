import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Providers } from "./providers";
import { getSiteSettings } from "@/lib/site-settings";
import { CustomCode } from "./CustomCode";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSiteSettings();
  const name = settings.websiteName || "ClawDeploy";
  const desc = "Deploy your OpenClaw instance in minutes. A fast, secure way to provision servers, connect channels, and go live.";
  return {
    title: { default: name, template: `%s · ${name}` },
    description: desc,
    applicationName: name,
    metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || "https://example.com"),
    alternates: { canonical: "/" },
    icons: settings.faviconUrl ? { icon: settings.faviconUrl } : undefined,
    openGraph: { title: name, description: desc, type: "website" },
    twitter: { card: "summary_large_image", title: name, description: desc },
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const settings = await getSiteSettings();
  return (
    <html lang="en" className="scroll-smooth">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-background text-foreground`}
      >
        <link
          rel="stylesheet"
          href="/api/themes/default/styles"
        />
        {settings.customHeader ? <CustomCode html={settings.customHeader} position="header" /> : null}
        <Providers>{children}</Providers>
        {settings.customFooter ? <CustomCode html={settings.customFooter} position="footer" /> : null}
      </body>
    </html>
  );
}
