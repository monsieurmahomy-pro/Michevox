"use client";

import { motion } from "framer-motion";
import { Check, Percent } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

const features = [
  "Boutiques illimitées",
  "Produits, catégories et tags",
  "Messagerie WhatsApp & CRM",
  "Campagnes et automatisation",
  "Paiements LengoPay + escrow",
  "Wallet vendeur & retraits",
  "Équipe multi-agents",
  "Assistant IA",
];

export default function Pricing() {
  return (
    <section id="pricing" className="py-20 md:py-28">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-12"
        >
          <span className="text-primary text-sm font-semibold uppercase tracking-wider">
            Tarification
          </span>
          <h2 className="text-3xl md:text-4xl font-bold mt-3">
            Plateforme gratuite. Vous ne payez que si vous vendez.
          </h2>
          <p className="text-muted-foreground mt-4 max-w-2xl mx-auto text-lg">
            Inscription, boutiques, WhatsApp, CRM et outils marketing :{" "}
            <strong className="text-foreground">0 XOF / mois</strong>. Michevox prélève{" "}
            <strong className="text-foreground">5&nbsp;% de commission</strong> sur chaque
            vente réalisée via votre boutique en ligne (après paiement client).
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="max-w-lg mx-auto"
        >
          <Card className="border-2 border-primary shadow-xl shadow-primary/10 relative overflow-hidden">
            <div className="absolute top-0 right-0 bg-primary text-primary-foreground text-xs font-bold px-4 py-1 rounded-bl-xl">
              Modèle marketplace
            </div>
            <CardContent className="p-8 pt-10">
              <div className="flex items-center gap-3 mb-6">
                <div className="h-12 w-12 rounded-xl bg-primary/10 flex items-center justify-center">
                  <Percent className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <h3 className="text-2xl font-bold">Accès complet</h3>
                  <p className="text-muted-foreground text-sm">Gratuit, sans engagement</p>
                </div>
              </div>

              <div className="mb-6 p-4 rounded-xl bg-muted/50 border">
                <p className="text-4xl font-bold text-primary">5%</p>
                <p className="text-sm text-muted-foreground mt-1">
                  de commission par vente (ex. vente 200&nbsp;000 GNF → vous recevez 190&nbsp;000
                  GNF après livraison confirmée)
                </p>
              </div>

              <ul className="space-y-3 mb-8">
                {features.map((f) => (
                  <li key={f} className="flex items-start gap-2 text-sm">
                    <Check className="h-5 w-5 text-primary shrink-0 mt-0.5" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>

              <Button className="w-full" size="lg" asChild>
                <Link href="/register">Créer mon compte gratuitement</Link>
              </Button>
              <p className="text-center text-xs text-muted-foreground mt-4">
                Fonds sécurisés en escrow jusqu&apos;à confirmation de livraison
              </p>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </section>
  );
}
