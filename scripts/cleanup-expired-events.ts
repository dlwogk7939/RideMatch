import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();

async function main() {
  const result = await db.event.deleteMany({
    where: { expiresAt: { lte: new Date() } },
  });
  console.log(`Deleted ${result.count} expired event(s).`);
}

main()
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : "Cleanup failed.");
    process.exitCode = 1;
  })
  .finally(async () => {
    await db.$disconnect();
  });
