import type { Metadata } from "next";
import Link from "next/link";
import { BadgeCheck, Search } from "lucide-react";
import PlatformShell from "@/components/marketplace/PlatformShell";
import BoutiquesDirectory from "@/components/marketplace/BoutiquesDirectory";
import { listMarketplaceShops } from "@/lib/marketplace/queries";
import { isShopCurrentlyCertified } from "@/lib/shop/certification-constants";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Boutiques",
  description:
    "Toutes les boutiques en ligne hébergées sur Michevox. Trouvez un vendeur, visitez sa vitrine en sous-domaine.",
};

export default async function BoutiquesPage({
  searchParams,
}: {
  searchParams: { q?: string; certified?: string };
}) {
  const q = searchParams.q?.trim() ?? "";
  const certifiedOnly = searchParams.certified === "1";
  const shops = (await listMarketplaceShops({ q, certifiedOnly })).map((s) => ({
    id: s.id,
    name: s.name,
    slug: s.slug,
    description: s.description,
    logoUrl: s.logoUrl,
    bannerUrl: s.bannerUrl,
    isCertified: isShopCurrentlyCertified(s),
    _count: s._count,
  }));

  return (
    <PlatformShell>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-primary mb-1">Annuaire Michevox</p>
            <h1 className="text-3xl md:text-4xl font-bold tracking-tight">Boutiques</h1>
            <p className="text-muted-foreground mt-2 max-w-2xl">
              Découvrez les boutiques de la plateforme. Les enseignes certifiées apparaissent en premier.
            </p>
          </div>
          <Button variant="outline" asChild>
            <Link href="/marketplace">Voir le Marketplace</Link>
          </Button>
        </div>

        <form className="flex flex-col sm:flex-row gap-2" action="/boutiques">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input
              name="q"
              defaultValue={q}
              placeholder="Rechercher une boutique…"
              className="flex h-11 w-full rounded-xl border border-input bg-background pl-10 pr-3 text-sm"
            />
          </div>
          {certifiedOnly && <input type="hidden" name="certified" value="1" />}
          <Button type="submit">Rechercher</Button>
          <Button variant={certifiedOnly ? "default" : "outline"} asChild>
            <Link
              href={
                certifiedOnly
                  ? `/boutiques${q ? `?q=${encodeURIComponent(q)}` : ""}`
                  : `/boutiques?certified=1${q ? `&q=${encodeURIComponent(q)}` : ""}`
              }
            >
              <BadgeCheck className="h-4 w-4 mr-1.5" />
              {certifiedOnly ? "Toutes les boutiques" : "Certifiées"}
            </Link>
          </Button>
        </form>

        <BoutiquesDirectory shops={shops} />
      </div>
    </PlatformShell>
  );
}
