/**
 * Promouvoir un utilisateur administrateur Michevox.
 * Usage: node scripts/set-admin.cjs votre@email.com
 */
const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

async function main() {
  const email = process.argv[2];
  if (!email) {
    console.error("Usage: node scripts/set-admin.cjs email@exemple.com");
    process.exit(1);
  }
  const user = await prisma.user.update({
    where: { email: email.toLowerCase().trim() },
    data: { role: "admin" },
  });
  console.log(`OK: ${user.email} est maintenant administrateur. Reconnectez-vous.`);
}

main()
  .catch((e) => {
    console.error(e.message);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
