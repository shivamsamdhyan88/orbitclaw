/**
 * Create a test user for local development.
 * Run: npx tsx scripts/create-test-user.ts
 *
 * Default: test@example.com / password123
 */
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const EMAIL = process.env.TEST_USER_EMAIL || "test@example.com";
const PASSWORD = process.env.TEST_USER_PASSWORD || "password123";

async function main() {
  const existing = await prisma.user.findUnique({ where: { email: EMAIL } });
  const passwordHash = await bcrypt.hash(PASSWORD, 12);

  if (existing) {
    const pw = await prisma.userPassword.findUnique({ where: { userId: existing.id } });
    if (pw) {
      await prisma.userPassword.update({
        where: { userId: existing.id },
        data: { passwordHash },
      });
    } else {
      await prisma.userPassword.create({
        data: { userId: existing.id, passwordHash },
      });
    }
    console.log(`Updated password for ${EMAIL}`);
  } else {
    await prisma.user.create({
      data: {
        email: EMAIL,
        name: "Test User",
        status: "active",
        plan: "free",
        password: { create: { passwordHash } },
      },
    });
    console.log(`Created user ${EMAIL}`);
  }
  console.log(`\nLogin with: ${EMAIL} / ${PASSWORD}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
