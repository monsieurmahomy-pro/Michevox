"use client";

import Link from "next/link";
import { Image as ImageIcon, MessageCircle, ShoppingCart, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { excerptWords, formatCurrency } from "@/lib/utils";
import { displayImageUrl } from "@/lib/cloudinary-transform";
import type { StorefrontProduct } from "@/lib/storefront/types";
import FlashCountdown from "@/components/shop/storefront/shared/FlashCountdown";
import { isFlashSaleActive } from "@/lib/commerce/pricing";
import type { CatalogView } from "@/components/ui/view-toggle";

type Props = {
  product: StorefrontProduct;
  accent: string;
  currency: string;
  onAdd: () => void;
  discussHref: string;
  href?: string;
  cardClass?: string;
  imageClass?: string;
  dark?: boolean;
  layout?: CatalogView;
};

export default function ProductCard({
  product,
  accent,
  currency,
  onAdd,
  discussHref,
  href,
  cardClass = "rounded-2xl border bg-card shadow-sm hover:shadow-lg",
  imageClass = "aspect-[4/3]",
  dark = false,
  layout = "grid",
}: Props) {
  const hasPromo =
    product.promoPrice != null &&
    product.price != null &&
    product.promoPrice < product.price &&
    isFlashSaleActive(product.promoEndsAt);
  const lowStock =
    product.status !== "out_of_stock" &&
    product.stock != null &&
    product.stock > 0 &&
    product.stock <= 5;
  const excerpt = excerptWords(product.description, 20);
  const muted = dark ? "text-zinc-400" : "text-muted-foreground";

  function Price() {
    if (product.status === "free") return <Badge variant="success">Gratuit</Badge>;
    if (product.status === "out_of_stock") return <Badge variant="secondary">Rupture</Badge>;
    if (hasPromo) {
      return (
        <div className="flex items-baseline gap-2">
          <span className="text-lg font-bold" style={{ color: accent }}>
            {formatCurrency(product.promoPrice!, currency)}
          </span>
          <span className={`text-sm line-through ${dark ? "text-zinc-500" : "text-muted-foreground"}`}>
            {formatCurrency(product.price ?? 0, currency)}
          </span>
        </div>
      );
    }
    return (
      <span className={`text-lg font-bold ${dark ? "text-zinc-100" : ""}`}>
        {formatCurrency(product.price ?? 0, currency)}
      </span>
    );
  }

  function Actions({ compact = false }: { compact?: boolean }) {
    return (
      <div className={`relative z-10 flex gap-2 ${compact ? "" : "mt-4"}`}>
        <Button
          size="sm"
          className={compact ? "" : "flex-1"}
          style={{ backgroundColor: accent }}
          disabled={product.status === "out_of_stock"}
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            if ((product.variants?.length ?? 0) > 0 && href) {
              window.location.href = href;
              return;
            }
            onAdd();
          }}
        >
          <ShoppingCart className="h-4 w-4 mr-1.5" />
          {(product.variants?.length ?? 0) > 0 ? "Choisir" : "Ajouter"}
        </Button>
        {product.allowNegotiation && (
          <Button size="sm" variant="outline" asChild>
            <a href={discussHref} target="_blank" rel="noopener noreferrer">
              <MessageCircle className="h-4 w-4" />
            </a>
          </Button>
        )}
      </div>
    );
  }

  function Title() {
    const cls = `font-semibold leading-snug line-clamp-2 ${layout === "list" ? "text-base" : "text-sm sm:text-base"} ${dark ? "text-zinc-50" : ""}`;
    if (href) {
      return (
        <Link href={href} className="relative z-[1]">
          <h3 className={`${cls} hover:underline`}>{product.title}</h3>
        </Link>
      );
    }
    return <h3 className={cls}>{product.title}</h3>;
  }

  function Tags() {
    const tags = (product.tags ?? []).slice(0, 3);
    if (tags.length === 0) return null;
    return (
      <div className="flex flex-wrap gap-1 mb-2">
        {tags.map((t) => (
          <span
            key={t.id}
            className="text-[10px] font-medium px-2 py-0.5 rounded-full text-white"
            style={{ backgroundColor: t.color }}
          >
            {t.name}
          </span>
        ))}
      </div>
    );
  }

  function ImageBox({ className }: { className: string }) {
    return (
      <div className={`relative ${className} bg-muted overflow-hidden`}>
        {href ? <Link href={href} className="absolute inset-0 z-[1]" aria-label={product.title} /> : null}
        {product.featuredImageUrl ? (
          <img
            src={displayImageUrl(product.featuredImageUrl, 700)}
            alt={product.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <ImageIcon className={`h-10 w-10 ${dark ? "text-zinc-600" : "text-muted-foreground/25"}`} />
          </div>
        )}
        {product.isFeatured && (
          <span className="absolute top-2 left-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500 text-white text-[10px] font-semibold shadow">
            <Star className="h-3 w-3 fill-current" /> Vedette
          </span>
        )}
        {hasPromo && (
          <span className="absolute top-2 right-2 flex flex-col items-end gap-1">
            <span className="px-2 py-0.5 rounded-full bg-destructive text-destructive-foreground text-[10px] font-bold">
              Promo
            </span>
            {product.promoEndsAt && isFlashSaleActive(product.promoEndsAt) && (
              <FlashCountdown endsAt={product.promoEndsAt} />
            )}
          </span>
        )}
        {lowStock && (
          <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded-full bg-amber-600 text-white text-[10px] font-semibold shadow">
            Plus que {product.stock}
          </span>
        )}
      </div>
    );
  }

  if (layout === "list") {
    return (
      <article className={`group flex overflow-hidden transition-all duration-300 ${cardClass}`}>
        <ImageBox className="h-24 w-24 sm:h-28 sm:w-28 shrink-0" />
        <div className="flex min-w-0 flex-1 flex-col sm:flex-row sm:items-center gap-3 p-3 sm:p-4">
          <div className="min-w-0 flex-1">
            <Tags />
            <Title />
            {excerpt ? <p className={`text-sm mt-1 line-clamp-2 break-words ${muted}`}>{excerpt}</p> : null}
            {href ? (
              <Link href={href} className={`relative z-[1] mt-1 inline-block text-xs font-medium ${dark ? "text-zinc-300" : "text-primary"}`}>
                Voir le détail
              </Link>
            ) : null}
          </div>
          <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
            <Price />
            <Actions compact />
          </div>
        </div>
      </article>
    );
  }

  return (
    <article className={`group flex flex-col overflow-hidden transition-all duration-300 ${cardClass}`}>
      <ImageBox className={imageClass} />
      <div className="flex flex-col flex-1 p-3 sm:p-4">
        <Tags />
        <Title />
        <div className="mt-auto pt-3">
          <Price />
        </div>
        <Actions />
      </div>
    </article>
  );
}
