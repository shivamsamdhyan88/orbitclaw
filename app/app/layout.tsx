import { requireUser } from "@/lib/user-guard";
import { getSiteSettings } from "@/lib/site-settings";
import { prisma } from "@/lib/prisma";
import { UserShell } from "./UserShell";
import { DeployModalProvider } from "./DeployModalContext";

async function getLayoutData(userId: number) {
  try {
    const [aiCreditsRes, botCountRes] = await Promise.all([
      prisma
        .$queryRaw<[{ credits: number | null; balanceCents: number | null }]>`
          SELECT credits, "balanceCents" FROM "UserAICredits" WHERE "userId" = ${userId}
        `
        .then((r) => r[0] ?? null),
      prisma.bot.count({ where: { ownerId: userId } }),
    ]);
    const credits =
      (aiCreditsRes?.credits ?? 0) ||
      (aiCreditsRes?.balanceCents ? Math.round((aiCreditsRes.balanceCents / 100) * 1000) : 0);
    return {
      aiCredits: credits,
      botCount: botCountRes ?? 0,
    };
  } catch {
    return { aiCredits: 0, botCount: 0 };
  }
}

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user } = await requireUser();
  const [settings, layoutData] = await Promise.all([
    getSiteSettings(),
    getLayoutData(user.id),
  ]);
  const { aiCredits, botCount } = layoutData;

  return (
    <DeployModalProvider stripeEnabled={settings.stripeEnabled} paypalEnabled={settings.paypalEnabled}>
      <div className="app-dashboard-shell">
      <UserShell
        email={user.email ?? "user"}
        logoUrl={settings.logoUrl}
        websiteName={settings.websiteName}
        plan={user.plan ?? "free"}
        aiCredits={typeof aiCredits === "number" ? aiCredits : 0}
        botCount={typeof botCount === "number" ? botCount : 0}
      >
        {children}
      </UserShell>
      </div>
    </DeployModalProvider>
  );
}

