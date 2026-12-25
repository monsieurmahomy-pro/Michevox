"use client";

import { useState } from "react";
import {
  Search,
  Shield,
  ShoppingCart,
  Sparkles,
  Store,
  Truck,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useStorefront } from "@/components/shop/storefront/useStorefront";
import StorefrontCart from "@/components/shop/storefront/StorefrontCart";
import StorefrontAuthButtons from "@/components/shop/storefront/shared/StorefrontAuthButtons";
import StorefrontAuthModal from "@/components/shop/storefront/shared/StorefrontAuthModal";
import ProductCard from "@/components/shop/storefront/shared/ProductCard";
import CategoryFilters from "@/components/shop/storefront/shared/CategoryFilters";
import type { StorefrontShop } from "@/lib/storefront/types";
import CertifiedBadge from "@/components/shop/CertifiedBadge";
import ViewToggle, { type CatalogView } from "@/components/ui/view-toggle";
import { shopHref } from "@/lib/shop-url";

export default function ClassicTemplate({ shop }: { shop: StorefrontShop }) {
  const sf = useStorefront(shop);
  const accent = sf.accent;
  const [view, setView] = useState<CatalogView>("grid");

  return (
    <main className="min-h-screen bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-muted/60 via-background to-background">
      <div className="sticky top-0 z-30 border-b bg-background/80 backdrop-blur-xl">
        <div className="max-w-[1440px] mx-auto px-4 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            {shop.logoUrl ? (
              <img src={shop.logoUrl} alt={`Logo ${shop.name}`} className="h-10 w-10 rounded-xl object-cover ring-1 ring-black/5" />
            ) : (
              <div
                className="h-10 w-10 rounded-xl flex items-center justify-center text-white shadow-sm"
                style={{ backgroundColor: accent }}
              >
                <Store className="h-5 w-5" />
              </div>
            )}
            <span className="font-semibold truncate text-base">{shop.name}</span>
            {shop.isCertified && <CertifiedBadge compact />}
          </div>
          <div className="hidden md:flex flex-1 max-w-md mx-6">
            <div className="relative w-full">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                className="pl-9 h-10 rounded-full bg-muted/50"
                placeholder="Rechercher un produit..."
                value={sf.search}
                onChange={(e) => sf.setSearch(e.target.value)}
              />
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <StorefrontAuthButtons sf={sf} accent={accent} />
            <Button
              size="sm"
              className="relative shrink-0 rounded-full"
              style={{ backgroundColor: accent }}
              onClick={() => sf.setShowCart(true)}
            >
              <ShoppingCart className="h-4 w-4 mr-1.5" />
              <span className="hidden sm:inline">Panier</span>
              {sf.cartCount > 0 && (
                <span className="absolute -top-2 -right-2 h-5 min-w-[20px] px-1 rounded-full bg-destructive text-destructive-foreground text-xs font-bold flex items-center justify-center">
                  {sf.cartCount}
                </span>
              )}
            </Button>
          </div>
        </div>
      </div>

      <section className="relative">
        <div className="h-52 md:h-80 overflow-hidden">
          {shop.bannerUrl ? (
            <img src={shop.bannerUrl} alt={`Bannière de ${shop.name}`} className="w-full h-full object-cover" />
          ) : (
            <div
              className="w-full h-full"
              style={{
                background: `linear-gradient(135deg, ${accent}55 0%, ${accent}18 45%, transparent 100%)`,
              }}
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-background via-background/50 to-transparent" />
        </div>
        <div className="max-w-[1440px] mx-auto px-4 -mt-20 relative z-10 pb-8">
          <div className="rounded-3xl border bg-card/90 backdrop-blur-xl shadow-xl p-5 md:p-8 flex flex-col md:flex-row md:items-end gap-5">
            {shop.logoUrl ? (
              <img
                src={shop.logoUrl}
                alt={`Logo ${shop.name}`}
                className="h-24 w-24 md:h-28 md:w-28 rounded-2xl border-4 border-background shadow-lg object-cover"
              />
            ) : (
              <div
                className="h-24 w-24 md:h-28 md:w-28 rounded-2xl border-4 border-background shadow-lg flex items-center justify-center text-white"
                style={{ backgroundColor: accent }}
              >
                <Store className="h-10 w-10" />
              </div>
            )}
            <div className="flex-1 min-w-0">
              <h1 className="text-3xl md:text-4xl font-bold tracking-tight inline-flex items-center gap-2 flex-wrap">
                {shop.name}
                {shop.isCertified && <CertifiedBadge />}
              </h1>
              <p className="text-muted-foreground mt-2 max-w-2xl">
                {shop.description ?? "Découvrez nos produits et commandez en toute simplicité."}
              </p>
              {shop.isCertified && (
                <p className="mt-2 text-sm text-sky-700 dark:text-sky-400">
                  Vendeur vérifié Michevox — paiement sécurisé et protection acheteur.
                </p>
              )}
              <div className="flex flex-wrap gap-4 mt-4 text-sm text-muted-foreground">
                <span className="inline-flex items-center gap-1.5">
                  <Shield className="h-4 w-4" style={{ color: accent }} /> Paiement sécurisé
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Truck className="h-4 w-4" style={{ color: accent }} /> Livraison rapide
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Sparkles className="h-4 w-4" style={{ color: accent }} /> {shop.products.length}{" "}
                  produit{shop.products.length > 1 ? "s" : ""}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-[1440px] mx-auto px-4 pb-20">
        <div className="md:hidden relative mb-4">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            className="pl-9 rounded-full"
            placeholder="Rechercher un produit..."
            value={sf.search}
            onChange={(e) => sf.setSearch(e.target.value)}
          />
        </div>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
          <CategoryFilters
            categoryId={sf.categoryId}
            setCategoryId={sf.setCategoryId}
            rootCategories={sf.rootCategories}
            featured={sf.featured}
            accent={accent}
            className="mb-0"
          />
          <ViewToggle value={view} onChange={setView} className="self-end" />
        </div>
        {sf.filteredProducts.length === 0 ? (
          <div className="text-center py-16 text-muted-foreground rounded-2xl border bg-card">
            Aucun produit ne correspond à votre recherche.
          </div>
        ) : (
          <div
            className={
              view === "list"
                ? "grid grid-cols-1 gap-4"
                : "grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 md:gap-5"
            }
          >
            {sf.filteredProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                accent={accent}
                currency={sf.currency}
                href={shopHref(shop.slug, `/produit/${product.id}`)}
                onAdd={() => sf.addToCart(product)}
                discussHref={sf.createDiscussLink(product)}
                layout={view}
                imageClass="aspect-[4/3]"
              />
            ))}
          </div>
        )}
        {shop.footerText && (
          <p className="text-center text-sm text-muted-foreground mt-12">{shop.footerText}</p>
        )}
      </div>
      <StorefrontCart sf={sf} accent={accent} />
      <StorefrontAuthModal sf={sf} />
    </main>
  );
}
