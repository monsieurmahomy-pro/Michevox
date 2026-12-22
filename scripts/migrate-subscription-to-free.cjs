/**
 * Passe tous les comptes sur subscriptionPlan = "free".
 * Usage: npm run db:migrate-free-access
 */
const { PrismaClient } = require("@prisma/client");

const LEGACY_PLANS = ["starter", "pro", "business", "premium", "enterprise"];

async function main() {
  const prisma = new PrismaClient();
  try {
    const legacy = await prisma.user.updateMany({
      where: { subscriptionPlan: { in: LEGACY_PLANS } },
      data: { subscriptionPlan: "free" },
    });

    const other = await prisma.user.updateMany({
      where: {
        NOT: { subscriptionPlan: "free" },
        subscriptionPlan: { notIn: LEGACY_PLANS },
      },
      data: { subscriptionPlan: "free" },
    });

    const total = legacy.count + other.count;
    console.log(
      `[michevox] Migration accès gratuit : ${total} compte(s) mis à jour (${legacy.count} anciennes formules).`
    );
    if (total === 0) {
      console.log("[michevox] Tous les comptes sont déjà sur le plan free.");
    }
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
