"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  Home,
  LayoutDashboard,
  MapPinOff,
  Search,
  Store,
} from "lucide-react";
import { Button } from "@/components/ui/button";

type NotFoundScreenProps = {
  title?: string;
  description?: string;
  homeHref?: string;
  homeLabel?: string;
  showDashboardLink?: boolean;
  variant?: "default" | "shop";
};

const tips = [
  "Vérifiez l’orthographe de l’adresse dans la barre du navigateur.",
  "Utilisez le menu pour retrouver votre dashboard ou vos boutiques.",
  "Si vous venez d’un lien externe, il est peut-être expiré.",
];

export default function NotFoundScreen({
  title = "Page introuvable",
  description = "La page que vous cherchez n’existe pas, a été déplacée ou n’est plus disponible.",
  homeHref = "/",
  homeLabel = "Retour à l’accueil",
  showDashboardLink = true,
  variant = "default",
}: NotFoundScreenProps) {
  const Icon = variant === "shop" ? Store : MapPinOff;

  return (
    <div className="relative min-h-screen overflow-hidden bg-background">
      <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-background to-emerald-500/5" />
      <div className="absolute -top-24 -left-24 h-72 w-72 rounded-full bg-primary/15 blur-3xl" />
      <div className="absolute top-1/3 -right-16 h-80 w-80 rounded-full bg-teal-500/10 blur-3xl" />
      <div className="absolute bottom-0 left-1/3 h-64 w-64 rounded-full bg-primary/10 blur-3xl" />

      <div className="relative mx-auto flex min-h-screen max-w-6xl flex-col justify-center px-4 py-16 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="grid items-center gap-10 lg:grid-cols-[1.1fr_0.9fr]"
        >
          <div>
            <Link
              href={homeHref}
              className="mb-8 inline-flex items-center gap-2.5 rounded-2xl border bg-card/70 px-4 py-2 shadow-sm backdrop-blur transition hover:bg-card"
            >
              <img src="/logo-michevox.png" alt="Michevox" className="h-9 w-9 rounded-full object-cover bg-black" />
              <span className="text-sm font-semibold">Michevox</span>
            </Link>

            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-4 py-1.5 text-sm font-medium text-primary">
              <Search className="h-4 w-4" />
              Erreur 404
            </div>

            <div className="mb-4 flex items-end gap-3">
              <span className="text-7xl font-black tracking-tight gradient-text sm:text-8xl">
                404
              </span>
              <span className="mb-3 text-sm font-medium uppercase tracking-[0.25em] text-muted-foreground">
                Introuvable
              </span>
            </div>

            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{title}</h1>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              {description}
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              <Button variant="gradient" size="lg" asChild>
                <Link href={homeHref}>
                  <Home className="mr-2 h-4 w-4" />
                  {homeLabel}
                </Link>
              </Button>
              {showDashboardLink && (
                <Button variant="outline" size="lg" asChild>
                  <Link href="/dashboard">
                    <LayoutDashboard className="mr-2 h-4 w-4" />
                    Ouvrir le dashboard
                  </Link>
                </Button>
              )}
              <Button
                variant="ghost"
                size="lg"
                type="button"
                onClick={() => window.history.back()}
              >
                <ArrowLeft className="mr-2 h-4 w-4" />
                Revenir en arrière
              </Button>
            </div>
          </div>

          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="relative"
          >
            <div className="glass-card relative overflow-hidden rounded-[2rem] border p-8 shadow-2xl shadow-primary/10">
              <div className="absolute inset-x-0 top-0 h-1 gradient-primary" />

              <div className="mx-auto mb-6 flex h-24 w-24 items-center justify-center rounded-[1.75rem] bg-primary/10">
                <Icon className="h-11 w-11 text-primary" strokeWidth={1.6} />
              </div>

              <div className="space-y-4">
                <div className="rounded-2xl border bg-background/80 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Ce que vous pouvez faire
                  </p>
                  <ul className="mt-3 space-y-3">
                    {tips.map((tip) => (
                      <li key={tip} className="flex items-start gap-3 text-sm text-foreground/90">
                        <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-primary" />
                        <span>{tip}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="rounded-2xl border bg-muted/40 p-4">
                    <p className="text-xs text-muted-foreground">Besoin d’aide ?</p>
                    <p className="mt-1 text-sm font-medium">Consultez votre espace Michevox</p>
                  </div>
                  <div className="rounded-2xl border bg-muted/40 p-4">
                    <p className="text-xs text-muted-foreground">Lien boutique</p>
                    <p className="mt-1 text-sm font-medium">Vérifiez le slug ou le sous-domaine</p>
                  </div>
                </div>
              </div>
            </div>

            <motion.div
              animate={{ y: [0, -8, 0] }}
              transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
              className="absolute -right-3 -top-3 rounded-2xl border bg-card px-4 py-3 shadow-lg"
            >
              <p className="text-xs text-muted-foreground">Statut</p>
              <p className="text-sm font-semibold text-primary">Page non trouvée</p>
            </motion.div>
          </motion.div>
        </motion.div>
      </div>
    </div>
  );
}
