/**
 * Créer ou promouvoir un administrateur Michevox.
 *
 * Usage:
 *   node scripts/create-admin.cjs email@exemple.com MotDePasse123 "Nom Admin"
 *   npm run admin:create -- email@exemple.com MotDePasse123 "Nom Admin"
 *
 * Variables optionnelles (.env) :
 *   ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_NAME
 */
const bcrypt = require("bcryptjs");
const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();

async function main() {
  const email = (process.argv[2] || process.env.ADMIN_EMAIL || "admin@michevox.com")
    .toLowerCase()
    .trim();
  const password = process.argv[3] || process.env.ADMIN_PASSWORD || "Michevox@Admin2026";
  const name = process.argv[4] || process.env.ADMIN_NAME || "Administrateur Michevox";

  if (password.length < 8) {
    console.error("Le mot de passe doit contenir au moins 8 caractères.");
    process.exit(1);
  }

  const existing = await prisma.user.findUnique({ where: { email } });

  if (existing) {
    const user = await prisma.user.update({
      where: { email },
      data: { role: "admin", isActive: true },
    });
    console.log(`Compte existant promu admin : ${user.email}`);
    console.log("Reconnectez-vous pour accéder à /kp-admin");
    return;
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await prisma.user.create({
    data: {
      name,
      email,
      passwordHash,
      role: "admin",
      subscriptionPlan: "free",
      isActive: true,
    },
  });

  console.log("Compte administrateur créé avec succès.");
  console.log(`Email    : ${user.email}`);
  console.log(`Mot de passe : ${password}`);
  console.log("URL admin : http://localhost:3000/kp-admin");
  console.log("\nChangez ce mot de passe après la première connexion.");
}

main()
  .catch((e) => {
    console.error(e.message);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
