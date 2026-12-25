"use client";

import { useState } from "react";
import { Crown, Search, ShoppingCart } from "lucide-react";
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

export default function LuxeNoirTemplate({ shop }: { shop: StorefrontShop }) {
  const sf = useStorefront(shop);
  const accent = sf.accent;
  const [view, setView] = useState<CatalogView>("grid");

  return (
    <main
      className="min-h-screen bg-zinc-950 text-zinc-100"
      style={{ fontFamily: shop.themeFont ?? "Georgia, serif" }}
    >
      <div className="sticky top-0 z-30 border-b border-zinc-800 bg-zinc-950/90 backdrop-blur-md">
        <div className="max-w-[1440px] mx-auto px-4 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <span className="font-serif italic truncate">{shop.name}</span>
            {shop.isCertified && <CertifiedBadge compact />}
          </div>
          <div className="flex items-center gap-2">
            <StorefrontAuthButtons sf={sf} accent={accent} variant="dark" />
            <Button
              size="sm"
              variant="outline"
              className="border-zinc-600 shrink-0"
              onClick={() => sf.setShowCart(true)}
            >
              <ShoppingCart className="h-4 w-4 mr-1" />
              {sf.cartCount > 0 ? sf.cartCount : "Panier"}
            </Button>
          </div>
        </div>
      </div>
      {shop.bannerUrl && (
        <div className="h-56 md:h-72 relative">
          <img src={shop.bannerUrl} alt={`Bannière de ${shop.name}`} className="w-full h-full object-cover opacity-60" />
          <div className="absolute inset-0 bg-gradient-to-b from-transparent to-zinc-950" />
        </div>
      )}
      <div className="max-w-[1440px] mx-auto px-6 -mt-20 relative z-10 text-center pb-10">
        <Crown className="h-8 w-8 mx-auto mb-4" style={{ color: accent }} />
        <h1 className="text-4xl md:text-5xl font-serif italic">{shop.name}</h1>
        {shop.isCertified && <div className="mt-3 flex justify-center"><CertifiedBadge /></div>}
        <p className="text-zinc-400 mt-4 max-w-xl mx-auto text-sm leading-relaxed">
          {shop.description ?? "L'excellence, livrée avec discrétion."}
        </p>
        <Button
          className="mt-8 rounded-full px-8 border"
          style={{ borderColor: accent, color: accent, background: "transparent" }}
          onClick={() => sf.setShowCart(true)}
        >
          <ShoppingCart className="h-4 w-4 mr-2" />
          Collection — {sf.cartCount} article{sf.cartCount !== 1 ? "s" : ""}
        </Button>
      </div>

      <div className="max-w-[1440px] mx-auto px-6 pb-20">
        <div className="relative mb-8 max-w-sm mx-auto">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500" />
          <Input
            className="pl-9 bg-zinc-900/80 border-zinc-700 rounded-full text-zinc-100"
            placeholder="Rechercher dans la collection..."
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
            pillClass="shrink-0 px-5 py-2 rounded-full text-sm border border-zinc-700 font-serif"
            dark
            className="justify-center mb-0"
          />
          <ViewToggle value={view} onChange={setView} variant="dark" className="self-end" />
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
              cardClass="rounded-xl border border-zinc-800 bg-zinc-900/50 backdrop-blur"
              imageClass="aspect-[4/3]"
              dark
              layout={view}
            />
          ))}
        </div>
        {shop.footerText && (
          <p className="text-center text-xs text-zinc-500 mt-16 font-serif italic">{shop.footerText}</p>
        )}
      </div>
      <StorefrontCart sf={sf} accent={accent} variant="dark" />
      <StorefrontAuthModal sf={sf} variant="dark" />
    </main>
  );
}
