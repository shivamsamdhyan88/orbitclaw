import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

let cachedPath: string | null = null;
let cacheTime = 0;
const CACHE_MS = 60_000;

async function getAdminBasePath(request: NextRequest): Promise<string> {
  if (cachedPath && Date.now() - cacheTime < CACHE_MS) {
    return cachedPath;
  }
  try {
    const url = new URL("/api/public/admin-path", request.nextUrl.origin);
    const res = await fetch(url.toString(), { cache: "no-store" });
    if (res.ok) {
      const data = (await res.json()) as { adminBasePath?: string };
      cachedPath = data.adminBasePath?.trim() || "admin";
      cacheTime = Date.now();
      return cachedPath;
    }
  } catch {
    // fallback
  }
  cachedPath = "admin";
  cacheTime = Date.now();
  return cachedPath;
}

const SKIP_PREFIXES = ["/api", "/_next", "/favicon", "/app", "/login", "/signup", "/deploy", "/marketplace", "/reset-password"];

export async function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname;

  if (pathname.startsWith("/api") || pathname.startsWith("/_next") || pathname.includes(".")) {
    return NextResponse.next();
  }
  const isAdminRelated = pathname === "/admin" || pathname.startsWith("/admin/");
  const isPossibleCustomAdmin = pathname.match(/^\/[a-z0-9_-]+(\/|$)/i) && !SKIP_PREFIXES.some((p) => pathname.startsWith(p));
  if (!isAdminRelated && !isPossibleCustomAdmin) {
    return NextResponse.next();
  }

  const adminBasePath = await getAdminBasePath(request);

  if (adminBasePath !== "admin") {
    if (pathname === "/admin" || pathname.startsWith("/admin/")) {
      const newPath = pathname.replace(/^\/admin/, `/${adminBasePath}`);
      return NextResponse.redirect(new URL(newPath, request.url));
    }
    if (pathname === `/${adminBasePath}` || pathname.startsWith(`/${adminBasePath}/`)) {
      const newPath = pathname.replace(new RegExp(`^/${adminBasePath}`), "/admin");
      return NextResponse.rewrite(new URL(newPath, request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/:segment/:path*"],
};
