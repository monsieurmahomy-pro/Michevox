import Link from "next/link";
import type { Metadata } from "next";
import LegalShell from "@/components/legal/LegalShell";

export const metadata: Metadata = {
  title: "Conditions de vente et de livraison",
  description:
    "Escrow, délais de confirmation de livraison et commission 5 % applicables aux boutiques Michevox en Guinée.",
};

export default function MarketplaceLegalPage() {
  return (
    <LegalShell>
      <article className="max-w-3xl mx-auto px-4 py-12 prose prose-neutral dark:prose-invert">
        <p className="text-sm text-muted-foreground">
          <Link href="/">← Retour</Link>
        </p>
        <h1>Politique de vente et de livraison — Marketplace Michevox</h1>
        <p className="lead">
          Document applicable aux achats effectués sur les boutiques hébergées par Michevox en
          Guinée. Dernière mise à jour : mai 2026.
        </p>

        <h2>1. Rôle de Michevox</h2>
        <p>
          Michevox est une plateforme technique mettant en relation vendeurs (boutiques) et
          acheteurs. Le contrat de vente est conclu entre le client et la boutique. Michevox
          encaisse le paiement via LengoPay, retient les fonds en escrow, prélève une commission
          de 5&nbsp;% sur chaque vente en ligne, puis libère le solde net au vendeur selon les
          règles ci-dessous.
        </p>

        <h2>2. Paiement et escrow (fonds bloqués)</h2>
        <ul>
          <li>
            Après paiement réussi, le montant de la commande <strong>ne crédite pas</strong>{" "}
            immédiatement le solde disponible du vendeur.
          </li>
          <li>
            Les fonds sont placés en <strong>escrow Michevox</strong> (solde bloqué) jusqu&apos;à
            validation par un administrateur de la plateforme ou libération automatique selon
            les délais de confirmation de livraison.
          </li>
          <li>
            Le vendeur peut demander un retrait uniquement sur son solde <strong>disponible</strong>
            , après déblocage.
          </li>
        </ul>

        <h2>3. Confirmation de réception par le client</h2>
        <p>
          Après chaque achat payé, le client reçoit un lien pour confirmer la réception du colis.
          Les délais pour confirmer volontairement sont :
        </p>
        <ul>
          <li>
            <strong>Conakry</strong> (communes de Conakry et zone urbaine) :{" "}
            <strong>3 jours</strong> à compter du paiement.
          </li>
          <li>
            <strong>Intérieur du pays</strong> : <strong>7 jours</strong> à compter du paiement.
          </li>
        </ul>
        <p>
          Si le client confirme la réception dans ce délai, la commande est marquée comme
          livrée côté client ; les fonds restent en escrow jusqu&apos;à{" "}
          <strong>validation par l&apos;administrateur Michevox</strong>, qui débloque le wallet
          de la boutique.
        </p>

        <h2>4. Absence de confirmation — réception présumée</h2>
        <p>
          Si le client ne confirme pas la réception dans le délai applicable (3 ou 7 jours),
          Michevox considère que la livraison a été effectuée avec succès. Les fonds escrow sont
          alors <strong>débloqués automatiquement</strong> sur le wallet de la boutique, sans
          action supplémentaire du client.
        </p>

        <h2>5. Obligations du vendeur</h2>
        <ul>
          <li>Expédier ou livrer le colis dans les délais annoncés sur sa boutique.</li>
          <li>Fournir un moyen de contact (WhatsApp) pour le suivi.</li>
          <li>Ne pas demander au client de payer en dehors de LengoPay pour la même commande.</li>
        </ul>

        <h2>6. Litiges</h2>
        <p>
          En cas de litige (colis non reçu, produit non conforme), le client doit contacter la
          boutique et Michevox avant la date d&apos;auto-libération. L&apos;administrateur peut
          suspendre la libération des fonds (statut commande en suspens) le temps de
          l&apos;investigation.
        </p>

        <h2>7. Commission et prix</h2>
        <p>
          L&apos;accès vendeur à la plateforme est gratuit. Michevox prélève 5&nbsp;% du montant
          TTC de chaque vente payée en ligne. Les prix affichés sur la boutique sont ceux
          facturés au client.
        </p>

        <h2>8. Contact</h2>
        <p>
          Pour toute question : support via votre espace Michevox ou le canal officiel indiqué sur{" "}
          <Link href="/">michevox.com</Link>.
        </p>
      </article>
    </LegalShell>
  );
}
