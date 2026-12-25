import Link from "next/link";
import { notFound } from "next/navigation";
import { Store } from "lucide-react";
import PlatformShell from "@/components/marketplace/PlatformShell";
import MarketplaceProductCard from "@/components/marketplace/MarketplaceProductCard";
import CertifiedBadge from "@/components/shop/CertifiedBadge";
import { Button } from "@/components/ui/button";
import { formatCurrency } from "@/lib/utils";
import { isShopCurrentlyCertified } from "@/lib/shop/certification-constants";
import { getMarketplaceProduct, getSimilarMarketplaceProducts } from "@/lib/marketplace/queries";
import { toMarketplaceCard } from "@/lib/marketplace/map-product";
import ProductGallery from "@/components/marketplace/ProductGallery";
import { shopHref } from "@/lib/shop-url";

export default async function MarketplaceProductPage({ params }: { params: { id: string } }) {
  const product = await getMarketplaceProduct(params.id);
  if (!product) notFound();

  const similar = await getSimilarMarketplaceProducts(product);
  const certified = isShopCurrentlyCertified(product.shop);
  const gallery = [
    ...(product.featuredImageUrl ? [product.featuredImageUrl] : []),
    ...product.images.map((img) => img.imageUrl),
  ].filter((url, index, arr) => url && arr.indexOf(url) === index);
  const hasPromo =
    product.promoPrice != null && product.price != null && product.promoPrice < product.price;

  return (
    <PlatformShell>
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-12">
        <nav className="text-sm text-muted-foreground flex flex-wrap gap-2">
          <Link href="/" className="hover:text-foreground">Accueil</Link>
          <span>/</span>
          <Link href="/marketplace" className="hover:text-foreground">Marketplace</Link>
          <span>/</span>
          <span className="text-foreground line-clamp-1">{product.title}</span>
        </nav>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12">
          <ProductGallery images={gallery} title={product.title} />
          <div className="space-y-5">
            {product.category && (
              <p className="text-xs uppercase tracking-wider text-muted-foreground">{product.category.name}</p>
            )}
            <h1 className="text-3xl md:text-4xl font-bold tracking-tight">{product.title}</h1>
            <Link href={shopHref(product.shop.slug)} className="inline-flex items-center gap-2 text-sm hover:text-primary">
              {product.shop.logoUrl ? (
                <img src={product.shop.logoUrl} alt={`Logo ${product.shop.name}`} className="h-8 w-8 rounded-full object-cover" />
              ) : (
                <Store className="h-5 w-5" />
              )}
              <span className="font-medium">{product.shop.name}</span>
              {certified && <CertifiedBadge compact />}
            </Link>
            <div>
              {product.status === "free" ? (
                <p className="text-2xl font-bold text-emerald-600">Gratuit</p>
              ) : hasPromo ? (
                <div className="flex items-baseline gap-3">
                  <p className="text-3xl font-bold">{formatCurrency(product.promoPrice!, product.shop.currency)}</p>
                  <p className="text-lg line-through text-muted-foreground">
                    {formatCurrency(product.price ?? 0, product.shop.currency)}
                  </p>
                </div>
              ) : (
                <p className="text-3xl font-bold">{formatCurrency(product.price ?? 0, product.shop.currency)}</p>
              )}
            </div>
            {product.description && (
              <div className="prose prose-sm dark:prose-invert max-w-none text-muted-foreground whitespace-pre-wrap">
                {product.description}
              </div>
            )}
            <div className="flex flex-wrap gap-3 pt-2">
              <Button asChild size="lg">
                <Link href={shopHref(product.shop.slug, `/produit/${product.id}`)}>Acheter dans la boutique</Link>
              </Button>
              <Button variant="outline" size="lg" asChild>
                <Link href={shopHref(product.shop.slug)}>Voir la boutique</Link>
              </Button>
            </div>
          </div>
        </div>

        {similar.length > 0 && (
          <section className="space-y-4">
            <h2 className="text-2xl font-semibold">Produits similaires</h2>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 md:gap-4">
              {similar.map((item) => (
                <MarketplaceProductCard key={item.id} product={toMarketplaceCard(item)} />
              ))}
            </div>
          </section>
        )}
      </div>
    </PlatformShell>
  );
}
