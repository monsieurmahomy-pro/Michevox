import Link from "next/link";
import type { Metadata } from "next";
import LegalShell from "@/components/legal/LegalShell";

export const metadata: Metadata = {
  title: "Politique cookies",
  description: "Cookies essentiels et mesure d’audience utilisés par Michevox.",
};

export default function CookiesPage() {
  return (
    <LegalShell>
      <article className="prose prose-neutral dark:prose-invert mx-auto max-w-3xl px-4 py-12">
        <p className="text-sm text-muted-foreground">
          <Link href="/">← Accueil</Link>
        </p>
        <h1>Politique cookies</h1>
        <p>Dernière mise à jour : 25 décembre 2026.</p>

        <h2>Cookies essentiels</h2>
        <ul>
          <li>
            <strong>michevox_token</strong> : session de connexion (HTTP-only, 7 jours).
          </li>
          <li>
            <strong>michevox-theme</strong> : préférence clair / sombre (stockage local).
          </li>
          <li>
            <strong>michevox-consent</strong> : votre choix cookies (stockage local).
          </li>
        </ul>

        <h2>Mesure d&apos;audience</h2>
        <p>
          Si vous acceptez « Tout accepter », Michevox active Vercel Analytics (pages vues
          agrégées, sans publicité ciblée). Vous pouvez rester sur « Essentiels uniquement ».
        </p>

        <h2>Gérer votre choix</h2>
        <p>
          Effacez les données du site dans votre navigateur, ou{" "}
          <Link href="/contact">contactez-nous</Link>. Voir aussi la{" "}
          <Link href="/legal/confidentialite">politique de confidentialité</Link>.
        </p>
      </article>
    </LegalShell>
  );
}
