"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BadgeCheck, Package, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import MarketplaceProductCard, {
  type MarketplaceProduct,
} from "@/components/marketplace/MarketplaceProductCard";
import ViewToggle, { type CatalogView } from "@/components/ui/view-toggle";

type Props = {
  products: MarketplaceProduct[];
  featured: MarketplaceProduct[];
  categories: string[];
  q: string;
  category: string;
  certifiedOnly: boolean;
  sort: string;
};

export default function MarketplaceCatalog({
  products,
  featured,
  categories,
  q,
  category,
  certifiedOnly,
  sort,
}: Props) {
  const router = useRouter();
  const [view, setView] = useState<CatalogView>("grid");

  function pushFilters(next: { category?: string; sort?: string; certified?: boolean; q?: string }) {
    const params = new URLSearchParams();
    const nextQ = next.q ?? q;
    const nextCategory = next.category ?? category;
    const nextSort = next.sort ?? sort;
    const nextCertified = next.certified ?? certifiedOnly;
    if (nextQ) params.set("q", nextQ);
    if (nextCategory) params.set("category", nextCategory);
    if (nextCertified) params.set("certified", "1");
    if (nextSort && nextSort !== "relevance") params.set("sort", nextSort);
    const qs = params.toString();
    router.push(qs ? `/marketplace?${qs}` : "/marketplace");
  }

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-primary mb-1">Catalogue Michevox</p>
          <h1 className="text-3xl md:text-4xl font-bold tracking-tight">Marketplace</h1>
          <p className="text-muted-foreground mt-2 max-w-2xl">
            Tous les produits des boutiques. Les articles certifiés sont mis en avant.
          </p>
        </div>
        <Button variant="outline" asChild>
          <Link href="/boutiques">Voir les boutiques</Link>
        </Button>
      </div>

      <form className="flex flex-col lg:flex-row gap-2" action="/marketplace">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <input
            name="q"
            defaultValue={q}
            placeholder="Rechercher un produit ou une boutique…"
            className="flex h-11 w-full rounded-xl border border-input bg-background pl-10 pr-3 text-sm"
          />
        </div>
        {certifiedOnly && <input type="hidden" name="certified" value="1" />}
        {category && <input type="hidden" name="category" value={category} />}
        {sort && sort !== "relevance" && <input type="hidden" name="sort" value={sort} />}
        <Button type="submit" className="h-11">Rechercher</Button>
        <Button
          type="button"
          variant={certifiedOnly ? "default" : "outline"}
          className="h-11"
          onClick={() => pushFilters({ certified: !certifiedOnly })}
        >
          <BadgeCheck className="h-4 w-4 mr-1.5" />
          {certifiedOnly ? "Tous les produits" : "Produits certifiés"}
        </Button>
      </form>

      <div className="flex flex-col sm:flex-row sm:items-center gap-3 justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <label className="text-sm font-medium whitespace-nowrap">Trier par catégorie</label>
          <select
            value={category}
            onChange={(e) => pushFilters({ category: e.target.value })}
            className="h-10 rounded-xl border border-input bg-background px-3 text-sm min-w-[180px]"
          >
            <option value="">Toutes les catégories</option>
            {categories.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
          <select
            value={sort}
            onChange={(e) => pushFilters({ sort: e.target.value })}
            className="h-10 rounded-xl border border-input bg-background px-3 text-sm"
          >
            <option value="relevance">Mise en avant</option>
            <option value="price_asc">Prix croissant</option>
            <option value="price_desc">Prix décroissant</option>
            <option value="name">Nom A-Z</option>
          </select>
        </div>
        <ViewToggle value={view} onChange={setView} className="self-end sm:self-auto" />
      </div>

      {!q && !certifiedOnly && !category && featured.length > 0 && view === "grid" && (
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <BadgeCheck className="h-5 w-5 text-sky-600" />
            <h2 className="text-xl font-semibold">Mis en avant — boutiques certifiées</h2>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 md:gap-4">
            {featured.map((product) => (
              <MarketplaceProductCard key={product.id} product={product} layout="grid" />
            ))}
          </div>
        </section>
      )}

      <section className="space-y-4">
        <h2 className="text-xl font-semibold">
          {category ? category : certifiedOnly ? "Produits des boutiques certifiées" : "Tous les produits"}
        </h2>
        {products.length === 0 ? (
          <EmptyState
            icon={Package}
            title="Aucun produit"
            description="Aucune offre ne correspond à votre recherche pour le moment."
          />
        ) : view === "list" ? (
          <div className="space-y-3">
            {products.map((product) => (
              <MarketplaceProductCard key={product.id} product={product} layout="list" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 md:gap-4">
            {products.map((product) => (
              <MarketplaceProductCard key={product.id} product={product} layout="grid" />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
