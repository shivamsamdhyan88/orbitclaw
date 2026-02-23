import { redirect } from "next/navigation";
import { getAdminBasePath } from "@/lib/admin-path";

export default async function AdminSettingsPage() {
  const basePath = await getAdminBasePath();
  redirect(`/${basePath}/settings/general`);
}
