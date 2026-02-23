import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import {
  getAdminSessionCookieName,
  verifyAdminSessionToken,
} from "@/lib/admin-session";
import { getAdminBasePath } from "@/lib/admin-path";

export async function getAdminEmailFromRequest(): Promise<string | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(getAdminSessionCookieName())?.value;
  if (!token) return null;
  const payload = verifyAdminSessionToken(token);
  return payload?.email ?? null;
}

// Back-compat name used by earlier routes.
export async function getAdminUsernameFromRequest(): Promise<string | null> {
  return getAdminEmailFromRequest();
}

export async function requireAdmin() {
  const email = await getAdminEmailFromRequest();
  if (!email) {
    const basePath = await getAdminBasePath();
    redirect(`/${basePath}/login`);
  }
  return { email, role: "super_admin" as const };
}

