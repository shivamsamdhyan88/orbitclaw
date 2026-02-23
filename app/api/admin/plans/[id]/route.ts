import { NextResponse } from "next/server";
import { getAdminEmailFromRequest } from "@/lib/admin-guard";
import { prisma } from "@/lib/prisma";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const email = await getAdminEmailFromRequest();
  if (!email) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const plan = await prisma.plan.findUnique({ where: { id } });
  if (!plan) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ plan });
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const email = await getAdminEmailFromRequest();
  if (!email) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return NextResponse.json({ error: "Invalid request body" }, { status: 400 });

  if (body.name !== undefined && !String(body.name).trim()) {
    return NextResponse.json({ error: "Name is required" }, { status: 400 });
  }
  if (body.slug !== undefined && !String(body.slug).trim()) {
    return NextResponse.json({ error: "Slug is required" }, { status: 400 });
  }

  const data: Record<string, unknown> = {};
  if (body.name !== undefined) data.name = String(body.name);
  if (body.slug !== undefined) data.slug = String(body.slug).toLowerCase().replace(/\s+/g, "-");
  if (body.priceUsd !== undefined) {
    data.priceUsd = Number(body.priceUsd);
  }
  if (body.serverCostUsd !== undefined) data.serverCostUsd = Number(body.serverCostUsd);
  if (body.interval !== undefined) data.interval = String(body.interval);
  if (body.vCpu !== undefined) data.vCpu = Number(body.vCpu);
  if (body.ramGb !== undefined) data.ramGb = Number(body.ramGb);
  if (body.ssdGb !== undefined) data.ssdGb = Number(body.ssdGb);
  if (body.aiCreditsCents !== undefined) data.aiCreditsCents = Number(body.aiCreditsCents);
  if (body.aiCredits !== undefined) data.aiCredits = Number(body.aiCredits);
  if (body.maxAgents !== undefined) data.maxAgents = Number(body.maxAgents);
  if (body.features !== undefined) data.features = body.features ? String(body.features) : null;
  if (body.active !== undefined) data.active = !!body.active;
  if (body.sortOrder !== undefined) data.sortOrder = Number(body.sortOrder);

  if (Object.keys(data).length === 0) {
    const plan = await prisma.plan.findUnique({ where: { id } });
    if (!plan) return NextResponse.json({ error: "Plan not found" }, { status: 404 });
    return NextResponse.json({ plan });
  }

  try {
    // Use raw SQL - Prisma client may be out of sync with schema (priceUsd, serverCostUsd)
    const updates: string[] = [];
    const values: unknown[] = [];
    let pos = 1;
    if (data.name !== undefined) {
      updates.push(`name = $${pos++}`);
      values.push(data.name);
    }
    if (data.slug !== undefined) {
      updates.push(`slug = $${pos++}`);
      values.push(data.slug);
    }
    if (data.priceUsd !== undefined) {
      updates.push(`"priceUsd" = $${pos++}`);
      values.push(data.priceUsd);
    }
    if (data.serverCostUsd !== undefined) {
      updates.push(`"serverCostUsd" = $${pos++}`);
      values.push(data.serverCostUsd);
    }
    if (data.interval !== undefined) {
      updates.push(`interval = $${pos++}`);
      values.push(data.interval);
    }
    if (data.vCpu !== undefined) {
      updates.push(`"vCpu" = $${pos++}`);
      values.push(data.vCpu);
    }
    if (data.ramGb !== undefined) {
      updates.push(`"ramGb" = $${pos++}`);
      values.push(data.ramGb);
    }
    if (data.ssdGb !== undefined) {
      updates.push(`"ssdGb" = $${pos++}`);
      values.push(data.ssdGb);
    }
    if (data.aiCreditsCents !== undefined) {
      updates.push(`"aiCreditsCents" = $${pos++}`);
      values.push(data.aiCreditsCents);
    }
    if (data.aiCredits !== undefined) {
      updates.push(`"aiCredits" = $${pos++}`);
      values.push(data.aiCredits);
    }
    if (data.maxAgents !== undefined) {
      updates.push(`"maxAgents" = $${pos++}`);
      values.push(data.maxAgents);
    }
    if (data.features !== undefined) {
      updates.push(`features = $${pos++}`);
      values.push(data.features);
    }
    if (data.active !== undefined) {
      updates.push(`active = $${pos++}`);
      values.push(data.active);
    }
    if (data.sortOrder !== undefined) {
      updates.push(`"sortOrder" = $${pos++}`);
      values.push(data.sortOrder);
    }

    if (updates.length > 0) {
      updates.push(`"updatedAt" = NOW()`);
      await prisma.$executeRawUnsafe(
        `UPDATE "Plan" SET ${updates.join(", ")} WHERE id = $${pos}`,
        ...values,
        id
      );
    }

    const plan = await prisma.plan.findUnique({ where: { id } });
    if (!plan) return NextResponse.json({ error: "Plan not found" }, { status: 404 });
    return NextResponse.json({ plan });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Update failed";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const email = await getAdminEmailFromRequest();
  if (!email) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  try {
    await prisma.plan.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Delete failed";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
