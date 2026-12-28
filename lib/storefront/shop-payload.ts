import { parseThemeConfig } from "@/lib/storefront/theme";
import type { StorefrontShop } from "@/lib/storefront/types";
import { isShopCurrentlyCertified } from "@/lib/shop/certification-constants";

type ShopWithRelations = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  logoUrl: string | null;
  bannerUrl: string | null;
  whatsappPhone: string | null;
  currency: string;
  themeColor: string;
  themeFont: string;
  headerLayout: string;
  footerText: string | null;
  storefrontTemplateId: string;
  themeConfig: string | null;
  isCertified?: boolean;
  certificationExpiresAt?: Date | null;
  categories: {
    id: string;
    name: string;
    parentId: string | null;
    children: { id: string; name: string }[];
  }[];
  products: {
    id: string;
    title: string;
    price: number | null;
    promoPrice: number | null;
    promoEndsAt?: Date | string | null;
    description: string | null;
    featuredImageUrl: string | null;
    status: string;
    allowNegotiation: boolean;
    isFeatured: boolean;
    stock?: number | null;
    categoryId: string | null;
    category?: { id: string; name: string } | null;
    images?: { id: string; imageUrl: string }[];
    tags: { tag: { id: string; name: string; color: string } }[];
    variants?: {
      id: string;
      size: string;
      color: string;
      sku: string | null;
      stock: number | null;
      imageUrl: string | null;
      isActive: boolean;
    }[];
  }[];
};

export function toStorefrontShop(shop: ShopWithRelations): StorefrontShop {
  return {
    id: shop.id,
    name: shop.name,
    slug: shop.slug,
    description: shop.description,
    logoUrl: shop.logoUrl,
    bannerUrl: shop.bannerUrl,
    whatsappPhone: shop.whatsappPhone,
    currency: shop.currency,
    themeColor: shop.themeColor,
    themeFont: shop.themeFont,
    headerLayout: shop.headerLayout,
    footerText: shop.footerText,
    storefrontTemplateId: shop.storefrontTemplateId,
    themeConfig: parseThemeConfig(shop.themeConfig),
    isCertified: isShopCurrentlyCertified({
      isCertified: Boolean(shop.isCertified),
      certificationExpiresAt: shop.certificationExpiresAt ?? null,
    }),
    categories: shop.categories.map((c) => ({
      id: c.id,
      name: c.name,
      parentId: c.parentId,
      children: c.children.map((ch) => ({ id: ch.id, name: ch.name })),
    })),
    products: shop.products.map((p) => ({
      id: p.id,
      title: p.title,
      price: p.price,
      promoPrice: p.promoPrice,
      promoEndsAt: p.promoEndsAt
        ? typeof p.promoEndsAt === "string"
          ? p.promoEndsAt
          : p.promoEndsAt.toISOString()
        : null,
      description: p.description,
      featuredImageUrl: p.featuredImageUrl,
      status: p.status,
      allowNegotiation: p.allowNegotiation,
      isFeatured: p.isFeatured,
      stock: p.stock ?? null,
      categoryId: p.categoryId,
      categoryName: p.category?.name ?? null,
      images: p.images ?? [],
      tags: p.tags.map((t) => t.tag),
      variants: (p.variants ?? [])
        .filter((v) => v.isActive)
        .map((v) => ({
          id: v.id,
          size: v.size,
          color: v.color,
          sku: v.sku,
          stock: v.stock,
          imageUrl: v.imageUrl,
          isActive: v.isActive,
        })),
    })),
  };
}
