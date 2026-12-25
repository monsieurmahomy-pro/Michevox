"use client";

import { useState } from "react";
import { Gem, Search, ShoppingCart } from "lucide-react";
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

export default function PrestigeGoldTemplate({ shop }: { shop: StorefrontShop }) {
  const sf = useStorefront(shop);
  const accent = sf.accent;
  const [view, setView] = useState<CatalogView>("grid");

  return (
    <main className="min-h-screen bg-gradient-to-br from-amber-50 via-white to-yellow-100/80">
      <div className="sticky top-0 z-30 border-b border-amber-200/60 bg-white/80 backdrop-blur-md">
        <div className="max-w-[1440px] mx-auto px-4 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <span className="font-semibold text-amber-900 truncate">{shop.name}</span>
            {shop.isCertified && <CertifiedBadge compact />}
          </div>
          <div className="flex items-center gap-2">
            <StorefrontAuthButtons sf={sf} accent={accent} variant="gold" />
            <Button
              size="sm"
              className="shrink-0 rounded-full"
              style={{ background: `linear-gradient(135deg, ${accent}, #ca8a04)` }}
              onClick={() => sf.setShowCart(true)}
            >
              <ShoppingCart className="h-4 w-4 mr-1" />
              {sf.cartCount > 0 ? sf.cartCount : "Panier"}
            </Button>
          </div>
        </div>
      </div>
      <div className="relative overflow-hidden">
        <div
          className="absolute inset-0 opacity-30"
          style={{
            background: `radial-gradient(circle at 30% 20%, ${accent}44, transparent 50%), radial-gradient(circle at 80% 0%, ${accent}22, transparent 40%)`,
          }}
        />
        <div className="relative max-w-[1440px] mx-auto px-4 py-12 md:py-16 text-center">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/70 backdrop-blur border border-amber-200/60 text-xs font-semibold text-amber-900 mb-6">
            <Gem className="h-3.5 w-3.5" style={{ color: accent }} />
            Collection Prestige
          </div>
          {shop.logoUrl && (
            <img
              src={shop.logoUrl}
              alt={`Logo ${shop.name}`}
              className="h-20 w-20 rounded-2xl mx-auto object-cover shadow-xl ring-4 ring-white/80 mb-6"
            />
          )}
          <h1 className="text-4xl md:text-5xl font-bold bg-gradient-to-r from-amber-900 to-yellow-700 bg-clip-text text-transparent">
            {shop.name}
          </h1>
          {shop.isCertified && <div className="mt-3 flex justify-center"><CertifiedBadge /></div>}
          <p className="text-amber-900/60 mt-4 max-w-lg mx-auto">
            {shop.description ?? "L'art du détail, sublimé par le digital."}
          </p>
          <Button
            className="mt-8 shadow-lg shadow-amber-900/10 rounded-full px-8"
            style={{ background: `linear-gradient(135deg, ${accent}, #ca8a04)` }}
            onClick={() => sf.setShowCart(true)}
          >
            <ShoppingCart className="h-4 w-4 mr-2" />
            Panier premium {sf.cartCount > 0 && `(${sf.cartCount})`}
          </Button>
        </div>
      </div>

      <div className="max-w-[1440px] mx-auto px-4 pb-20">
        <div className="relative mb-8 max-w-lg mx-auto">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-amber-700/40" />
          <Input
            className="pl-11 rounded-full border-amber-200/80 bg-white/80 backdrop-blur shadow-sm"
            placeholder="Explorer la collection..."
            value={sf.search}
            onChange={(e) => sf.setSearch(e.target.value)}
          />
        </div>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-10">
          <CategoryFilters
            categoryId={sf.categoryId}
            setCategoryId={sf.setCategoryId}
            rootCategories={sf.rootCategories}
            featured={sf.featured}
            accent={accent}
            pillClass="shrink-0 px-5 py-2 rounded-full text-sm font-medium border border-amber-200/60 bg-white/60 backdrop-blur"
            className="justify-center mb-0"
          />
          <ViewToggle value={view} onChange={setView} variant="gold" className="self-end" />
        </div>
        <div
          className={
            view === "list"
              ? "grid grid-cols-1 gap-4"
              : "grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 md:gap-6"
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
              cardClass="rounded-2xl border border-white/80 bg-white/70 backdrop-blur-md shadow-lg shadow-amber-900/5 hover:shadow-xl"
              imageClass="aspect-[4/3] rounded-t-xl"
              layout={view}
            />
          ))}
        </div>
        {shop.footerText && (
          <p className="text-center text-sm text-amber-800/50 mt-14">{shop.footerText}</p>
        )}
      </div>
      <StorefrontCart sf={sf} accent={accent} />
      <StorefrontAuthModal sf={sf} variant="gold" />
    </main>
  );
}
