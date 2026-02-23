import { getSiteSettings } from "@/lib/site-settings";

/** Returns the admin base path (e.g. "admin" or "cpanel"). Used for redirects. */
export async function getAdminBasePath(): Promise<string> {
  const settings = await getSiteSettings();
  const path = settings.adminBasePath?.trim();
  return path && /^[a-z0-9_-]+$/i.test(path) ? path : "admin";
}
