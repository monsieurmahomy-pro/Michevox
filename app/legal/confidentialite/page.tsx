import Link from "next/link";
import type { Metadata } from "next";
import LegalShell from "@/components/legal/LegalShell";

export const metadata: Metadata = {
  title: "Politique de confidentialité",
  description:
    "Comment Michevox collecte, utilise et protège les données personnelles des vendeurs, clients et visiteurs.",
};

export default function PrivacyPage() {
  return (
    <LegalShell>
      <article className="prose prose-neutral dark:prose-invert mx-auto max-w-3xl px-4 py-12">
        <p className="text-sm text-muted-foreground">
          <Link href="/">← Accueil</Link>
        </p>
        <h1>Politique de confidentialité</h1>
        <p>Dernière mise à jour : 25 décembre 2026.</p>

        <h2>1. Responsable du traitement</h2>
        <p>
          Michevox, plateforme de commerce en ligne et d&apos;outils vendeur, est responsable
          des traitements décrits ici. Contact :{" "}
          <Link href="/contact">page Contact</Link>.
        </p>

        <h2>2. Données collectées</h2>
        <ul>
          <li>Compte : nom, email, mot de passe haché, rôle, téléphone éventuel.</li>
          <li>Boutique : contenus, produits, commandes, messages clients.</li>
          <li>Paiements : références LengoPay, montants, statut — jamais le PIN Mobile Money.</li>
          <li>Technique : cookies de session, thème, adresse IP pour la sécurité.</li>
          <li>Mesure d&apos;audience : pages vues agrégées, uniquement si vous acceptez.</li>
        </ul>

        <h2>3. Finalités</h2>
        <p>
          Fournir le service (boutiques, commandes, escrow, WhatsApp), sécuriser les comptes,
          respecter nos obligations, améliorer le produit, et — avec consentement — mesurer
          l&apos;audience.
        </p>

        <h2>4. Base et conservation</h2>
        <p>
          Les données de compte et de commande sont conservées le temps de la relation
          commerciale puis archivées selon les délais légaux. Vous pouvez demander l&apos;accès,
          la rectification ou la suppression via <Link href="/contact">Contact</Link> ou votre
          espace compte.
        </p>

        <h2>5. Partage</h2>
        <p>
          Prestataires techniques : hébergement Vercel, base PostgreSQL Neon, images Cloudinary,
          paiements LengoPay, emails/WhatsApp si vous les activez. Aucune vente de données à des
          annonceurs.
        </p>

        <h2>6. Cookies</h2>
        <p>
          Détail dans la <Link href="/legal/cookies">politique cookies</Link>. Les cookies
          essentiels (connexion, thème) sont nécessaires au fonctionnement.
        </p>

        <h2>7. Sécurité</h2>
        <p>
          Mots de passe hachés, cookies HTTP-only, HTTPS en production, accès admin restreint.
          Aucune clé secrète n&apos;est exposée dans le navigateur.
        </p>
      </article>
    </LegalShell>
  );
}
