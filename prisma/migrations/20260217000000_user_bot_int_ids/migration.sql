-- Migration: User.id and Bot.id from String (cuid) to Int (autoincrement)
-- Handles existing data by mapping old IDs to new sequential integers

-- ========== USER MIGRATION ==========

-- 1. Create User ID mapping (old cuid -> new int)
CREATE TABLE "_user_id_map" (
  "old_id" TEXT NOT NULL PRIMARY KEY,
  "new_id" INT NOT NULL
);

INSERT INTO "_user_id_map" ("old_id", "new_id")
SELECT "id", row_number() OVER (ORDER BY "createdAt") FROM "User";

-- 2. Add new id column to User
ALTER TABLE "User" ADD COLUMN "id_new" INT;

UPDATE "User" u SET "id_new" = m."new_id" FROM "_user_id_map" m WHERE u."id" = m."old_id";

-- 3. Drop sequentialId if exists (from previous schema)
ALTER TABLE "User" DROP COLUMN IF EXISTS "sequentialId";

-- 4. Drop all FK constraints referencing User
ALTER TABLE "UserLoginHistory" DROP CONSTRAINT IF EXISTS "UserLoginHistory_userId_fkey";
ALTER TABLE "UserPassword" DROP CONSTRAINT IF EXISTS "UserPassword_userId_fkey";
ALTER TABLE "Account" DROP CONSTRAINT IF EXISTS "Account_userId_fkey";
ALTER TABLE "Session" DROP CONSTRAINT IF EXISTS "Session_userId_fkey";
ALTER TABLE "Billing" DROP CONSTRAINT IF EXISTS "Billing_userId_fkey";
ALTER TABLE "AdminEvent" DROP CONSTRAINT IF EXISTS "AdminEvent_userId_fkey";
ALTER TABLE "UserBalance" DROP CONSTRAINT IF EXISTS "UserBalance_userId_fkey";
ALTER TABLE "UserAICredits" DROP CONSTRAINT IF EXISTS "UserAICredits_userId_fkey";
ALTER TABLE "AffiliateReferral" DROP CONSTRAINT IF EXISTS "AffiliateReferral_referrerId_fkey";
ALTER TABLE "AffiliateReferral" DROP CONSTRAINT IF EXISTS "AffiliateReferral_referredId_fkey";
ALTER TABLE "NotificationRead" DROP CONSTRAINT IF EXISTS "NotificationRead_userId_fkey";
ALTER TABLE "AICreditUsage" DROP CONSTRAINT IF EXISTS "AICreditUsage_userId_fkey";
ALTER TABLE "Invoice" DROP CONSTRAINT IF EXISTS "Invoice_userId_fkey";
ALTER TABLE "PendingDeployment" DROP CONSTRAINT IF EXISTS "PendingDeployment_userId_fkey";
ALTER TABLE "Bot" DROP CONSTRAINT IF EXISTS "Bot_ownerId_fkey";

-- 5. Add userId_new to child tables and populate
ALTER TABLE "UserLoginHistory" ADD COLUMN "userId_new" INT;
UPDATE "UserLoginHistory" c SET "userId_new" = m."new_id" FROM "_user_id_map" m WHERE c."userId" = m."old_id";

ALTER TABLE "UserPassword" ADD COLUMN "userId_new" INT;
UPDATE "UserPassword" c SET "userId_new" = m."new_id" FROM "_user_id_map" m WHERE c."userId" = m."old_id";

ALTER TABLE "Account" ADD COLUMN "userId_new" INT;
UPDATE "Account" c SET "userId_new" = m."new_id" FROM "_user_id_map" m WHERE c."userId" = m."old_id";

ALTER TABLE "Session" ADD COLUMN "userId_new" INT;
UPDATE "Session" c SET "userId_new" = m."new_id" FROM "_user_id_map" m WHERE c."userId" = m."old_id";

ALTER TABLE "Billing" ADD COLUMN "userId_new" INT;
UPDATE "Billing" c SET "userId_new" = m."new_id" FROM "_user_id_map" m WHERE c."userId" = m."old_id";

ALTER TABLE "AdminEvent" ADD COLUMN "userId_new" INT;
UPDATE "AdminEvent" c SET "userId_new" = m."new_id" FROM "_user_id_map" m WHERE c."userId" = m."old_id";

ALTER TABLE "UserBalance" ADD COLUMN "userId_new" INT;
UPDATE "UserBalance" c SET "userId_new" = m."new_id" FROM "_user_id_map" m WHERE c."userId" = m."old_id";

ALTER TABLE "UserAICredits" ADD COLUMN "userId_new" INT;
UPDATE "UserAICredits" c SET "userId_new" = m."new_id" FROM "_user_id_map" m WHERE c."userId" = m."old_id";

ALTER TABLE "AffiliateReferral" ADD COLUMN "referrerId_new" INT;
UPDATE "AffiliateReferral" c SET "referrerId_new" = m."new_id" FROM "_user_id_map" m WHERE c."referrerId" = m."old_id";

ALTER TABLE "AffiliateReferral" ADD COLUMN "referredId_new" INT;
UPDATE "AffiliateReferral" c SET "referredId_new" = m."new_id" FROM "_user_id_map" m WHERE c."referredId" = m."old_id";

ALTER TABLE "NotificationRead" ADD COLUMN "userId_new" INT;
UPDATE "NotificationRead" c SET "userId_new" = m."new_id" FROM "_user_id_map" m WHERE c."userId" = m."old_id";

ALTER TABLE "AICreditUsage" ADD COLUMN "userId_new" INT;
UPDATE "AICreditUsage" c SET "userId_new" = m."new_id" FROM "_user_id_map" m WHERE c."userId" = m."old_id";

ALTER TABLE "Invoice" ADD COLUMN "userId_new" INT;
UPDATE "Invoice" c SET "userId_new" = m."new_id" FROM "_user_id_map" m WHERE c."userId" = m."old_id";

ALTER TABLE "PendingDeployment" ADD COLUMN "userId_new" INT;
UPDATE "PendingDeployment" c SET "userId_new" = m."new_id" FROM "_user_id_map" m WHERE c."userId" = m."old_id";

ALTER TABLE "Bot" ADD COLUMN "ownerId_new" INT;
UPDATE "Bot" c SET "ownerId_new" = m."new_id" FROM "_user_id_map" m WHERE c."ownerId" = m."old_id";

-- 6. Drop old columns, rename new columns (User)
ALTER TABLE "User" DROP CONSTRAINT "User_pkey";
ALTER TABLE "User" DROP COLUMN "id";
ALTER TABLE "User" RENAME COLUMN "id_new" TO "id";
ALTER TABLE "User" ADD PRIMARY KEY ("id");

-- Child tables: drop old, rename new
ALTER TABLE "UserLoginHistory" DROP COLUMN "userId";
ALTER TABLE "UserLoginHistory" RENAME COLUMN "userId_new" TO "userId";

ALTER TABLE "UserPassword" DROP COLUMN "userId";
ALTER TABLE "UserPassword" RENAME COLUMN "userId_new" TO "userId";

ALTER TABLE "Account" DROP COLUMN "userId";
ALTER TABLE "Account" RENAME COLUMN "userId_new" TO "userId";

ALTER TABLE "Session" DROP COLUMN "userId";
ALTER TABLE "Session" RENAME COLUMN "userId_new" TO "userId";

ALTER TABLE "Billing" DROP COLUMN "userId";
ALTER TABLE "Billing" RENAME COLUMN "userId_new" TO "userId";

ALTER TABLE "AdminEvent" DROP COLUMN "userId";
ALTER TABLE "AdminEvent" RENAME COLUMN "userId_new" TO "userId";

ALTER TABLE "UserBalance" DROP COLUMN "userId";
ALTER TABLE "UserBalance" RENAME COLUMN "userId_new" TO "userId";

ALTER TABLE "UserAICredits" DROP COLUMN "userId";
ALTER TABLE "UserAICredits" RENAME COLUMN "userId_new" TO "userId";

ALTER TABLE "AffiliateReferral" DROP COLUMN "referrerId";
ALTER TABLE "AffiliateReferral" RENAME COLUMN "referrerId_new" TO "referrerId";

ALTER TABLE "AffiliateReferral" DROP COLUMN "referredId";
ALTER TABLE "AffiliateReferral" RENAME COLUMN "referredId_new" TO "referredId";

ALTER TABLE "NotificationRead" DROP COLUMN "userId";
ALTER TABLE "NotificationRead" RENAME COLUMN "userId_new" TO "userId";

ALTER TABLE "AICreditUsage" DROP COLUMN "userId";
ALTER TABLE "AICreditUsage" RENAME COLUMN "userId_new" TO "userId";

ALTER TABLE "Invoice" DROP COLUMN "userId";
ALTER TABLE "Invoice" RENAME COLUMN "userId_new" TO "userId";

ALTER TABLE "PendingDeployment" DROP COLUMN "userId";
ALTER TABLE "PendingDeployment" RENAME COLUMN "userId_new" TO "userId";

ALTER TABLE "Bot" DROP COLUMN "ownerId";
ALTER TABLE "Bot" RENAME COLUMN "ownerId_new" TO "ownerId";

-- 7. Create sequence for User for future inserts
CREATE SEQUENCE IF NOT EXISTS "User_id_seq";
SELECT setval('"User_id_seq"', COALESCE((SELECT MAX("id") FROM "User"), 1));
ALTER TABLE "User" ALTER COLUMN "id" SET DEFAULT nextval('"User_id_seq"');

-- ========== BOT MIGRATION ==========

-- 8. Create Bot ID mapping
CREATE TABLE "_bot_id_map" (
  "old_id" TEXT NOT NULL PRIMARY KEY,
  "new_id" INT NOT NULL
);

INSERT INTO "_bot_id_map" ("old_id", "new_id")
SELECT "id", row_number() OVER (ORDER BY "createdAt") FROM "Bot";

-- 9. Add new id column to Bot
ALTER TABLE "Bot" ADD COLUMN "id_new" INT;

UPDATE "Bot" b SET "id_new" = m."new_id" FROM "_bot_id_map" m WHERE b."id" = m."old_id";

-- 10. Drop sequentialId from Bot if exists
ALTER TABLE "Bot" DROP COLUMN IF EXISTS "sequentialId";

-- 11. Drop FK constraints referencing Bot
ALTER TABLE "AdminEvent" DROP CONSTRAINT IF EXISTS "AdminEvent_botId_fkey";
ALTER TABLE "AICreditUsage" DROP CONSTRAINT IF EXISTS "AICreditUsage_botId_fkey";
ALTER TABLE "PendingDeployment" DROP CONSTRAINT IF EXISTS "PendingDeployment_botId_fkey";

-- 12. Add botId_new to child tables
ALTER TABLE "AdminEvent" ADD COLUMN "botId_new" INT;
UPDATE "AdminEvent" c SET "botId_new" = m."new_id" FROM "_bot_id_map" m WHERE c."botId" = m."old_id";

ALTER TABLE "AICreditUsage" ADD COLUMN "botId_new" INT;
UPDATE "AICreditUsage" c SET "botId_new" = m."new_id" FROM "_bot_id_map" m WHERE c."botId" = m."old_id";

ALTER TABLE "PendingDeployment" ADD COLUMN "botId_new" INT;
UPDATE "PendingDeployment" c SET "botId_new" = m."new_id" FROM "_bot_id_map" m WHERE c."botId" = m."old_id";

-- 13. PendingDeployment references Invoice - Invoice has pendingDeploymentId which references PendingDeployment.id (cuid)
-- Invoice.pendingDeploymentId stays as TEXT (references PendingDeployment.id which is still cuid) - no change needed for that
-- PendingDeployment.botId is what we're changing

-- 14. Drop Bot PK, swap id columns
ALTER TABLE "Bot" DROP CONSTRAINT "Bot_pkey";
ALTER TABLE "Bot" DROP COLUMN "id";
ALTER TABLE "Bot" RENAME COLUMN "id_new" TO "id";
ALTER TABLE "Bot" ADD PRIMARY KEY ("id");

-- 15. Swap botId in child tables
ALTER TABLE "AdminEvent" DROP COLUMN "botId";
ALTER TABLE "AdminEvent" RENAME COLUMN "botId_new" TO "botId";

ALTER TABLE "AICreditUsage" DROP COLUMN "botId";
ALTER TABLE "AICreditUsage" RENAME COLUMN "botId_new" TO "botId";

ALTER TABLE "PendingDeployment" DROP COLUMN "botId";
ALTER TABLE "PendingDeployment" RENAME COLUMN "botId_new" TO "botId";

-- 16. Create sequence for Bot
CREATE SEQUENCE IF NOT EXISTS "Bot_id_seq";
SELECT setval('"Bot_id_seq"', COALESCE((SELECT MAX("id") FROM "Bot"), 1));
ALTER TABLE "Bot" ALTER COLUMN "id" SET DEFAULT nextval('"Bot_id_seq"');

-- 17. Re-add all foreign keys
ALTER TABLE "UserLoginHistory" ADD CONSTRAINT "UserLoginHistory_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "UserPassword" ADD CONSTRAINT "UserPassword_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Account" ADD CONSTRAINT "Account_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Session" ADD CONSTRAINT "Session_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Billing" ADD CONSTRAINT "Billing_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "AdminEvent" ADD CONSTRAINT "AdminEvent_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "UserBalance" ADD CONSTRAINT "UserBalance_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "UserAICredits" ADD CONSTRAINT "UserAICredits_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "AffiliateReferral" ADD CONSTRAINT "AffiliateReferral_referrerId_fkey" FOREIGN KEY ("referrerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "AffiliateReferral" ADD CONSTRAINT "AffiliateReferral_referredId_fkey" FOREIGN KEY ("referredId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "NotificationRead" ADD CONSTRAINT "NotificationRead_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "AICreditUsage" ADD CONSTRAINT "AICreditUsage_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Invoice" ADD CONSTRAINT "Invoice_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "PendingDeployment" ADD CONSTRAINT "PendingDeployment_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Bot" ADD CONSTRAINT "Bot_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "AdminEvent" ADD CONSTRAINT "AdminEvent_botId_fkey" FOREIGN KEY ("botId") REFERENCES "Bot"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "AICreditUsage" ADD CONSTRAINT "AICreditUsage_botId_fkey" FOREIGN KEY ("botId") REFERENCES "Bot"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "PendingDeployment" ADD CONSTRAINT "PendingDeployment_botId_fkey" FOREIGN KEY ("botId") REFERENCES "Bot"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- 18. Drop mapping tables
DROP TABLE "_user_id_map";
DROP TABLE "_bot_id_map";
