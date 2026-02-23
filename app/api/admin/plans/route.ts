import { NextResponse } from "next/server";
import { getAdminEmailFromRequest } from "@/lib/admin-guard";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const email = await getAdminEmailFromRequest();
  if (!email) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const plans = await prisma.plan.findMany({
    orderBy: { sortOrder: "asc" },
  });
  return NextResponse.json({ plans });
}

export async function POST(req: Request) {
  const email = await getAdminEmailFromRequest();
  if (!email) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body?.name || !body?.slug) {
    return NextResponse.json({ error: "name and slug required" }, { status: 400 });
  }

  const priceUsd = Number(body.priceUsd) || 0;
  const slug = String(body.slug).toLowerCase().replace(/\s+/g, "-");
  const name = String(body.name);
  const interval = (body.interval as string) || "monthly";
  const vCpu = Number(body.vCpu) || 2;
  const ramGb = Number(body.ramGb) || 2;
  const ssdGb = Number(body.ssdGb) || 20;
  const aiCredits = Number(body.aiCredits) || 0;
  const serverCostUsd = Number(body.serverCostUsd) || 0;
  const maxAgents = Number(body.maxAgents) || 1;
  const features = body.features ? String(body.features) : null;
  const active = body.active !== false;
  const sortOrder = Number(body.sortOrder) || 0;

  try {
    const [plan] = await prisma.$queryRaw<
      { id: string; name: string; slug: string; priceUsd: number; interval: string; vCpu: number; ramGb: number; ssdGb: number; aiCredits: number; serverCostUsd: number; maxAgents: number; features: string | null; active: boolean; sortOrder: number }[]
    >`
      INSERT INTO "Plan" (id, name, slug, "priceUsd", interval, "vCpu", "ramGb", "ssdGb", "aiCreditsCents", "aiCredits", "freeCreditsCostUsd", "serverCostUsd", "maxAgents", features, active, "sortOrder", "createdAt", "updatedAt")
      VALUES (gen_random_uuid()::text, ${name}, ${slug}, ${priceUsd}, ${interval}, ${vCpu}, ${ramGb}, ${ssdGb}, 0, ${aiCredits}, 0, ${serverCostUsd}, ${maxAgents}, ${features}, ${active}, ${sortOrder}, NOW(), NOW())
      RETURNING id, name, slug, "priceUsd", interval, "vCpu", "ramGb", "ssdGb", "aiCredits", "serverCostUsd", "maxAgents", features, active, "sortOrder"
    `;
    return NextResponse.json({ plan: plan ?? { id: "", name, slug, priceUsd, interval, vCpu, ramGb, ssdGb, aiCredits, serverCostUsd, maxAgents, features, active, sortOrder } });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Create failed";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
