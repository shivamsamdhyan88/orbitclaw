-- Backfill priceUsd from priceCents where priceUsd is 0 (legacy data)
UPDATE "Plan" SET "priceUsd" = "priceCents"::float / 100.0
WHERE "priceUsd" = 0 AND "priceCents" > 0;

-- Drop deprecated priceCents column
ALTER TABLE "Plan" DROP COLUMN IF EXISTS "priceCents";
