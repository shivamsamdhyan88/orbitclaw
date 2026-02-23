import { getSiteSettings } from "@/lib/site-settings";
import HomePageClient from "./HomePageClient";

export default async function HomePage() {
  const settings = await getSiteSettings();
  const initialSiteSettings = {
    logoUrl: settings.logoUrl,
    websiteName: settings.websiteName,
    signupEnabled: settings.signupEnabled,
  };
  return <HomePageClient initialSiteSettings={initialSiteSettings} />;
}
