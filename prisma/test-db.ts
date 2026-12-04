
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("Testing PRINCORA PAY database...");

  const merchant = await prisma.merchant.upsert({
    where: {
      email: "test@princora.com",
    },
    update: {},
    create: {
      name: "PRINCORA PAY Test Merchant",
      email: "test@princora.com",
    },
  });

  console.log("Merchant created or found:", merchant);

  const merchants = await prisma.merchant.findMany();

  console.log("Total merchants:", merchants.length);

  console.log("Database read/write test successful!");
}

main()
  .catch((error) => {
    console.error("Database test failed:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
