import { redirect } from "next/navigation";
import { getAdminBasePath } from "@/lib/admin-path";

export default async function AdminIndexPage() {
  const basePath = await getAdminBasePath();
  redirect(`/${basePath}/dashboard`);
}

