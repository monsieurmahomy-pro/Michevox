"use client";

import Link from "next/link";
import { MessageCircle, Share2, ShoppingCart, Store } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useStorefront } from "@/components/shop/storefront/useStorefront";
import StorefrontCart from "@/components/shop/storefront/StorefrontCart";
import StorefrontAuthButtons from "@/components/shop/storefront/shared/StorefrontAuthButtons";
import StorefrontAuthModal from "@/components/shop/storefront/shared/StorefrontAuthModal";
import ProductCard from "@/components/shop/storefront/shared/ProductCard";
import ProductGallery from "@/components/marketplace/ProductGallery";
import CertifiedBadge from "@/components/shop/CertifiedBadge";
import { formatCurrency } from "@/lib/utils";
import type { StorefrontShop } from "@/lib/storefront/types";
import ProductReviews from "@/components/shop/storefront/shared/ProductReviews";
import FlashCountdown from "@/components/shop/storefront/shared/FlashCountdown";
import { isFlashSaleActive } from "@/lib/commerce/pricing";
import { platformUrl, shopHref } from "@/lib/shop-url";
import { useState } from "react";
import VariantPicker from "@/components/shop/storefront/VariantPicker";

export default function StorefrontProductDetail({
  shop,
  productId,
}: {
  shop: StorefrontShop;
  productId: string;
}) {
  const sf = useStorefront(shop);
  const accent = sf.accent;
  const product = shop.products.find((p) => p.id === productId);
  const [size, setSize] = useState("");
  const [color, setColor] = useState("");

  if (!product) {
    return (
      <main className="min-h-screen flex items-center justify-center p-8">
        <p className="text-muted-foreground">Produit introuvable.</p>
      </main>
    );
  }

  const gallery = [
    ...(product.featuredImageUrl ? [product.featuredImageUrl] : []),
    ...(product.images ?? []).map((img) => img.imageUrl),
  ].filter((url, i, arr) => url && arr.indexOf(url) === i);

  const similar = shop.products
    .filter(
      (p) =>
        p.id !== product.id &&
        (product.categoryId ? p.categoryId === product.categoryId : true)
    )
    .slice(0, 10);

  const variants = product.variants ?? [];
  const needsSize = variants.some((v) => Boolean(v.size));
  const needsColor = variants.some((v) => Boolean(v.color));
  const selectedVariant =
    variants.find(
      (v) =>
        (!needsSize || v.size === size) &&
        (!needsColor || v.color === color) &&
        (v.stock == null || v.stock > 0)
    ) ?? null;
  const needsVariant = variants.length > 0;
  const variantReady =
    !needsVariant ||
    (( !needsSize || Boolean(size) ) && ( !needsColor || Boolean(color) ) && Boolean(selectedVariant));

  const hasPromo =
    product.promoPrice != null &&
    product.price != null &&
    product.promoPrice < product.price &&
    isFlashSaleActive(product.promoEndsAt);

  return (
    <main className="min-h-screen bg-gradient-to-b from-muted/40 to-background">
      <header className="sticky top-0 z-30 border-b bg-background/90 backdrop-blur-md">
        <div className="max-w-[1440px] mx-auto px-4 h-16 flex items-center justify-between gap-3">
          <Link href={shopHref(shop.slug)} className="flex items-center gap-2 min-w-0">
            {shop.logoUrl ? (
              <img src={shop.logoUrl} alt={`Logo ${shop.name}`} className="h-9 w-9 rounded-xl object-cover" />
            ) : (
              <div className="h-9 w-9 rounded-xl flex items-center justify-center text-white" style={{ backgroundColor: accent }}>
                <Store className="h-5 w-5" />
              </div>
            )}
            <span className="font-semibold truncate">{shop.name}</span>
            {shop.isCertified && <CertifiedBadge compact />}
          </Link>
          <div className="flex items-center gap-2">
            <StorefrontAuthButtons sf={sf} accent={accent} />
            <Button size="sm" style={{ backgroundColor: accent }} onClick={() => sf.setShowCart(true)}>
              <ShoppingCart className="h-4 w-4 mr-1.5" />
              Panier {sf.cartCount > 0 ? `(${sf.cartCount})` : ""}
            </Button>
          </div>
        </div>
      </header>

      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-8 space-y-12">
        <nav className="text-sm text-muted-foreground flex flex-wrap gap-2">
          <Link href={platformUrl("/marketplace")} className="hover:text-foreground">Marketplace</Link>
          <span>/</span>
          <Link href={shopHref(shop.slug)} className="hover:text-foreground">{shop.name}</Link>
          <span>/</span>
          <span className="text-foreground line-clamp-1">{product.title}</span>
        </nav>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12">
          <ProductGallery images={gallery} title={product.title} />
          <div className="space-y-5">
            {product.categoryName && (
              <p className="text-xs uppercase tracking-wider text-muted-foreground">{product.categoryName}</p>
            )}
            <h1 className="text-3xl md:text-4xl font-bold tracking-tight">{product.title}</h1>
            <div>
              {product.status === "free" ? (
                <p className="text-2xl font-bold text-emerald-600">Gratuit</p>
              ) : hasPromo ? (
                <div className="space-y-2">
                <div className="flex items-baseline gap-3">
                  <p className="text-3xl font-bold" style={{ color: accent }}>
                    {formatCurrency(product.promoPrice!, sf.currency)}
                  </p>
                  <p className="text-lg line-through text-muted-foreground">
                    {formatCurrency(product.price ?? 0, sf.currency)}
                  </p>
                </div>
                {product.promoEndsAt && <FlashCountdown endsAt={product.promoEndsAt} />}
                </div>
              ) : (
                <p className="text-3xl font-bold">{formatCurrency(product.price ?? 0, sf.currency)}</p>
              )}
            </div>
            {product.description && (
              <p className="text-muted-foreground whitespace-pre-wrap leading-relaxed">{product.description}</p>
            )}
            {product.stock != null && product.stock > 0 && product.stock <= 5 && product.status !== "out_of_stock" && (
              <p className="text-sm font-medium text-amber-700">Plus que {product.stock} en stock — commandez vite.</p>
            )}
            <VariantPicker product={product} size={size} color={color} onSize={setSize} onColor={setColor} />
            {needsVariant && !variantReady && (
              <p className="text-sm text-amber-700">Choisissez la taille et la couleur pour commander.</p>
            )}
            <div className="flex flex-wrap gap-2">
            <Button
              size="lg"
              className="w-full sm:w-auto"
              style={{ backgroundColor: accent }}
              disabled={product.status === "out_of_stock" || !variantReady}
              onClick={() => sf.addToCart(product, { variantId: selectedVariant?.id, size, color })}
            >
              <ShoppingCart className="h-4 w-4 mr-2" />
              {product.status === "out_of_stock" ? "Rupture de stock" : "Ajouter au panier"}
            </Button>
            {sf.createDiscussLink(product) !== "#" && (
              <Button size="lg" variant="outline" asChild>
                <a href={sf.createDiscussLink(product)} target="_blank" rel="noopener noreferrer">
                  <MessageCircle className="h-4 w-4 mr-2" />
                  Discuter sur WhatsApp
                </a>
              </Button>
            )}
            <Button
              size="lg"
              variant="outline"
              type="button"
              onClick={() => {
                const url = window.location.href;
                const text = `${product.title} chez ${shop.name}`;
                if (navigator.share) {
                  void navigator.share({ title: product.title, text, url }).catch(() => {
                    window.open(`https://wa.me/?text=${encodeURIComponent(`${text}\n${url}`)}`, "_blank", "noopener,noreferrer");
                  });
                  return;
                }
                window.open(`https://wa.me/?text=${encodeURIComponent(`${text}\n${url}`)}`, "_blank", "noopener,noreferrer");
              }}
            >
              <Share2 className="h-4 w-4 mr-2" />
              Partager
            </Button>
            </div>
          </div>
        </div>

        <ProductReviews
          slug={shop.slug}
          productId={product.id}
          accent={accent}
          currency={sf.currency}
          onAdd={(p) => sf.addToCart(p)}
          discussHref={(p) => sf.createDiscussLink(p)}
          canReview={Boolean(sf.customer)}
        />

        {similar.length > 0 && (
          <section className="space-y-4">
            <h2 className="text-2xl font-semibold">Produits similaires</h2>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 md:gap-5">
              {similar.map((item) => (
                <ProductCard
                  key={item.id}
                  product={item}
                  accent={accent}
                  currency={sf.currency}
                  href={shopHref(shop.slug, `/produit/${item.id}`)}
                  onAdd={() => sf.addToCart(item)}
                  discussHref={sf.createDiscussLink(item)}
                />
              ))}
            </div>
          </section>
        )}
      </div>
      <StorefrontCart sf={sf} accent={accent} />
      <StorefrontAuthModal sf={sf} />
    </main>
  );
}
