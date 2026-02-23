import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  // Migrate existing plans: set priceUsd from priceCents if not set
  await prisma.$executeRaw`
    UPDATE "Plan" SET "priceUsd" = "priceCents" / 100.0
    WHERE ("priceUsd" IS NULL OR "priceUsd" = 0) AND "priceCents" > 0
  `;

  const existing = await prisma.plan.findFirst({ where: { slug: "starter" } });
  if (!existing) {
    await prisma.plan.create({
      data: {
        name: "Starter",
        slug: "starter",
        priceUsd: 50,
        priceCents: 5000,
        interval: "monthly",
        vCpu: 2,
        ramGb: 2,
        ssdGb: 20,
        aiCreditsCents: 1500,
        aiCredits: 15000, // $15 worth free credits
        freeCreditsCostUsd: 15,
        serverCostUsd: 20,
        maxAgents: 1,
        active: true,
        sortOrder: 0,
      },
    });
    console.log("Created default Starter plan ($50/mo)");
  }

  // Default credit packs (1 USD = 1000 credits)
  const packs = [
    { priceCents: 1000, credits: 10000, isPopular: false, sortOrder: 0 },
    { priceCents: 2500, credits: 25000, isPopular: true, sortOrder: 1 },
    { priceCents: 5000, credits: 50000, isPopular: false, sortOrder: 2 },
    { priceCents: 10000, credits: 100000, isPopular: false, sortOrder: 3 },
  ];
  for (const p of packs) {
    const exists = await prisma.creditPack.findFirst({
      where: { priceCents: p.priceCents },
    });
    if (!exists) {
      await prisma.creditPack.create({ data: p });
      console.log(`Created credit pack $${p.priceCents / 100} -> ${p.credits} credits`);
    }
  }

  // Default model pricing (cost, API price - adjust as per provider pricing)
  const defaultModels = [
    { modelId: "gpt-4o-mini", modelName: "GPT-4o Mini", provider: "openai", costPer1kUsd: 0.00015, sellingPricePer1kUsd: 0.0003, sortOrder: 0 },
    { modelId: "gpt-4o", modelName: "GPT-4o", provider: "openai", costPer1kUsd: 0.0025, sellingPricePer1kUsd: 0.005, sortOrder: 1 },
    { modelId: "claude-3-5-haiku", modelName: "Claude 3.5 Haiku", provider: "anthropic", costPer1kUsd: 0.00025, sellingPricePer1kUsd: 0.0005, sortOrder: 2 },
    { modelId: "claude-3-5-sonnet", modelName: "Claude 3.5 Sonnet", provider: "anthropic", costPer1kUsd: 0.003, sellingPricePer1kUsd: 0.006, sortOrder: 3 },
    { modelId: "gemini-2.5-flash", modelName: "Gemini 2.5 Flash", provider: "google", costPer1kUsd: 0.00015, sellingPricePer1kUsd: 0.0003, sortOrder: 4 },
  ];
  for (const m of defaultModels) {
    const exists = await prisma.modelCreditConfig.findUnique({ where: { modelId: m.modelId } });
    if (!exists) {
      await prisma.modelCreditConfig.create({ data: m });
      console.log(`Created model pricing: ${m.modelName}`);
    }
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
