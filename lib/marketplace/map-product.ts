import { isShopCurrentlyCertified } from "@/lib/shop/certification-constants";
import type { MarketplaceProduct } from "@/components/marketplace/MarketplaceProductCard";

type ProductRow = {
  id: string;
  title: string;
  description: string | null;
  price: number | null;
  promoPrice: number | null;
  featuredImageUrl: string | null;
  status: string;
  isFeatured: boolean;
  category?: { id: string; name: string } | null;
  shop: {
    id: string;
    name: string;
    slug: string;
    logoUrl: string | null;
    currency: string;
    isCertified: boolean;
    certificationExpiresAt: Date | null;
  };
};

export function toMarketplaceCard(p: ProductRow): MarketplaceProduct {
  return {
    id: p.id,
    title: p.title,
    description: p.description,
    price: p.price,
    promoPrice: p.promoPrice,
    featuredImageUrl: p.featuredImageUrl,
    status: p.status,
    isFeatured: p.isFeatured,
    categoryName: p.category?.name ?? null,
    shop: {
      id: p.shop.id,
      name: p.shop.name,
      slug: p.shop.slug,
      logoUrl: p.shop.logoUrl,
      currency: p.shop.currency,
      isCertified: isShopCurrentlyCertified(p.shop),
    },
  };
}
