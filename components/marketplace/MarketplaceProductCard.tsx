import Link from "next/link";
import { Image as ImageIcon, Store } from "lucide-react";
import { excerptWords, formatCurrency } from "@/lib/utils";
import CertifiedBadge from "@/components/shop/CertifiedBadge";
import { shopHref } from "@/lib/shop-url";
import { displayImageUrl } from "@/lib/cloudinary-transform";

export type MarketplaceProduct = {
  id: string;
  title: string;
  description: string | null;
  price: number | null;
  promoPrice: number | null;
  featuredImageUrl: string | null;
  status: string;
  isFeatured: boolean;
  categoryName?: string | null;
  shop: {
    id: string;
    name: string;
    slug: string;
    logoUrl: string | null;
    currency: string;
    isCertified: boolean;
  };
};

function Price({ product }: { product: MarketplaceProduct }) {
  const hasPromo =
    product.promoPrice != null &&
    product.price != null &&
    product.promoPrice < product.price;

  if (product.status === "free") {
    return <span className="text-sm font-semibold text-emerald-600">Gratuit</span>;
  }
  if (hasPromo) {
    return (
      <div className="flex items-baseline gap-2">
        <span className="text-lg font-bold">{formatCurrency(product.promoPrice!, product.shop.currency)}</span>
        <span className="text-sm line-through text-muted-foreground">
          {formatCurrency(product.price ?? 0, product.shop.currency)}
        </span>
      </div>
    );
  }
  return (
    <span className="text-lg font-bold">{formatCurrency(product.price ?? 0, product.shop.currency)}</span>
  );
}

export default function MarketplaceProductCard({
  product,
  layout = "grid",
}: {
  product: MarketplaceProduct;
  layout?: "grid" | "list";
}) {
  const href = `/marketplace/${product.id}`;

  if (layout === "list") {
    const excerpt = excerptWords(product.description, 20);
    return (
      <article className="group flex gap-3 sm:gap-4 overflow-hidden rounded-xl border bg-card p-3 shadow-sm hover:shadow-md transition-all">
        <Link href={href} className="relative h-20 w-20 sm:h-24 sm:w-24 shrink-0 rounded-lg overflow-hidden bg-muted">
          {product.featuredImageUrl ? (
            <img
              src={displayImageUrl(product.featuredImageUrl, 400)}
              alt={product.title}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <ImageIcon className="h-8 w-8 text-muted-foreground/25" />
            </div>
          )}
        </Link>
        <div className="min-w-0 flex-1 flex flex-col sm:flex-row sm:items-center gap-2">
          <div className="min-w-0 flex-1">
            <Link href={href}>
              <h3 className="font-semibold text-base leading-snug line-clamp-2 group-hover:text-primary transition-colors">
                {product.title}
              </h3>
            </Link>
            {product.categoryName && (
              <p className="text-xs text-muted-foreground mt-0.5">{product.categoryName}</p>
            )}
            {excerpt ? (
              <p className="text-sm text-muted-foreground mt-1 line-clamp-2 break-words hidden sm:block">
                {excerpt}
              </p>
            ) : null}
            <Link href={href} className="mt-1 inline-block text-xs font-medium text-primary">
              Voir le détail
            </Link>
          </div>
          <div className="shrink-0 sm:text-right">
            <Price product={product} />
            <Link
              href={shopHref(product.shop.slug)}
              className="mt-1 text-xs text-muted-foreground inline-flex items-center gap-1.5 hover:text-foreground"
            >
              {product.shop.logoUrl ? (
                <img src={displayImageUrl(product.shop.logoUrl, 80)} alt={`Logo ${product.shop.name}`} className="h-5 w-5 rounded-full object-cover" />
              ) : (
                <Store className="h-4 w-4" />
              )}
              {product.shop.name}
              {product.shop.isCertified && <CertifiedBadge compact />}
            </Link>
          </div>
        </div>
      </article>
    );
  }

  return (
    <article className="group flex flex-col overflow-hidden rounded-xl border bg-card shadow-sm hover:shadow-lg transition-all">
      <Link href={href} className="relative aspect-[4/3] bg-muted overflow-hidden">
        {product.featuredImageUrl ? (
          <img
            src={displayImageUrl(product.featuredImageUrl, 600)}
            alt={product.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <ImageIcon className="h-10 w-10 text-muted-foreground/25" />
          </div>
        )}
        {product.shop.isCertified && (
          <div className="absolute top-2 left-2">
            <CertifiedBadge compact />
          </div>
        )}
      </Link>
      <div className="p-3 flex-1 flex flex-col">
        {product.categoryName && (
          <p className="text-[11px] uppercase tracking-wide text-muted-foreground mb-1 truncate">
            {product.categoryName}
          </p>
        )}
        <Link href={href}>
          <h3 className="font-semibold text-sm leading-snug line-clamp-2 group-hover:text-primary transition-colors">
            {product.title}
          </h3>
        </Link>
        <div className="mt-2">
          <Price product={product} />
        </div>
        <Link
          href={shopHref(product.shop.slug)}
          className="mt-auto pt-2 text-xs text-muted-foreground inline-flex items-center gap-1.5 hover:text-foreground"
        >
          {product.shop.logoUrl ? (
            <img src={displayImageUrl(product.shop.logoUrl, 80)} alt={`Logo ${product.shop.name}`} className="h-4 w-4 rounded-full object-cover" />
          ) : (
            <Store className="h-3.5 w-3.5" />
          )}
          <span className="truncate">{product.shop.name}</span>
        </Link>
      </div>
    </article>
  );
}
