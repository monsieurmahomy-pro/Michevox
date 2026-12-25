import Link from "next/link";
import type { Metadata } from "next";
import LegalShell from "@/components/legal/LegalShell";

export const metadata: Metadata = {
  title: "Conditions générales d’utilisation",
  description:
    "Conditions d’utilisation de Michevox : comptes vendeurs, boutiques, commissions, paiements et responsabilités.",
};

export default function TermsPage() {
  return (
    <LegalShell>
      <article className="prose prose-neutral dark:prose-invert mx-auto max-w-3xl px-4 py-12">
        <p className="text-sm text-muted-foreground">
          <Link href="/">← Accueil</Link>
        </p>
        <h1>Conditions générales d&apos;utilisation</h1>
        <p>Dernière mise à jour : 25 décembre 2026.</p>

        <h2>1. Objet</h2>
        <p>
          Michevox fournit une plateforme SaaS permettant de créer des boutiques en ligne,
          d&apos;encaisser des paiements, de gérer un CRM WhatsApp et des outils marketing.
        </p>

        <h2>2. Compte</h2>
        <p>
          L&apos;inscription est gratuite. Vous êtes responsable de la confidentialité de vos
          identifiants et des contenus publiés sur vos boutiques. Les comptes inactifs ou
          frauduleux peuvent être suspendus.
        </p>

        <h2>3. Boutiques et sous-domaines</h2>
        <p>
          Chaque boutique publiée est accessible via un sous-domaine{" "}
          <code>slug.michevox.com</code>. Le slug ne doit pas usurper une marque, un service
          Michevox ou un nom trompeur.
        </p>

        <h2>4. Commission</h2>
        <p>
          L&apos;accès vendeur est gratuit. Michevox prélève 5&nbsp;% sur chaque vente payée en
          ligne via la boutique. Les fonds sont d&apos;abord placés en escrow. Voir aussi les{" "}
          <Link href="/legal/marketplace">conditions de vente et livraison</Link>.
        </p>

        <h2>5. Interdictions</h2>
        <ul>
          <li>Produits illégaux, contrefaçons, contenus haineux ou trompeurs.</li>
          <li>Contournement du paiement plateforme pour éviter la commission.</li>
          <li>Atteinte à la sécurité, spam, scraping abusif.</li>
        </ul>

        <h2>6. Responsabilité</h2>
        <p>
          Le contrat de vente est conclu entre le client et la boutique. Michevox est
          intermédiaire technique (hébergement, paiement, escrow). Michevox n&apos;est pas
          responsable des retards de livraison du vendeur, sous réserve de sa mission
          d&apos;escrow.
        </p>

        <h2>7. Résiliation</h2>
        <p>
          Vous pouvez cesser d&apos;utiliser le service à tout moment. Michevox peut clôturer un
          compte en cas de violation grave de ces conditions.
        </p>

        <h2>8. Droit applicable</h2>
        <p>
          Les présentes sont interprétées selon le droit guinéen, sans préjudice des droits
          impératifs du consommateur.
        </p>
      </article>
    </LegalShell>
  );
}
