import Link from "next/link";
import type { Metadata } from "next";
import LegalShell from "@/components/legal/LegalShell";

export const metadata: Metadata = {
  title: "Mentions légales",
  description: "Éditeur, hébergement et contact de la plateforme Michevox.",
};

export default function MentionsPage() {
  return (
    <LegalShell>
      <article className="prose prose-neutral dark:prose-invert mx-auto max-w-3xl px-4 py-12">
        <p className="text-sm text-muted-foreground">
          <Link href="/">← Accueil</Link>
        </p>
        <h1>Mentions légales</h1>
        <p>Dernière mise à jour : 25 décembre 2026.</p>

        <h2>Éditeur</h2>
        <p>
          Plateforme <strong>Michevox</strong> — commerce en ligne, CRM et outils vendeur.
          Site public : <Link href="https://michevox.com">https://michevox.com</Link>.
        </p>

        <h2>Hébergement</h2>
        <p>
          Application : Vercel. Base de données : Neon (PostgreSQL). Médias : Cloudinary.
        </p>

        <h2>Paiements</h2>
        <p>
          Les encaissements Mobile Money / cartes sont traités par LengoPay. Michevox ne
          stocke pas les codes secrets de paiement.
        </p>

        <h2>Contact</h2>
        <p>
          Pour toute demande : <Link href="/contact">formulaire de contact</Link>.
        </p>
      </article>
    </LegalShell>
  );
}
