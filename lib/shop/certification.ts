import { prisma } from "@/lib/prisma";
import {
  CERTIFICATION_DURATION_MONTHS,
  isShopCurrentlyCertified,
  maxFeaturedProducts,
  type ShopCertificationFields,
} from "@/lib/shop/certification-constants";

export {
  CERTIFICATION_PRICE_GNF,
  CERTIFICATION_DURATION_MONTHS,
  CERTIFICATION_CURRENCY,
  MAX_FEATURED_STANDARD,
  MAX_FEATURED_CERTIFIED,
  CERTIFIED_PRIVILEGES,
  isShopCurrentlyCertified,
  certifiedShopWhere,
  maxFeaturedProducts,
} from "@/lib/shop/certification-constants";
export type { ShopCertificationFields } from "@/lib/shop/certification-constants";

export async function activateShopCertification(
  shopId: string,
  durationMonths = CERTIFICATION_DURATION_MONTHS
) {
  const expiresAt = new Date();
  expiresAt.setMonth(expiresAt.getMonth() + durationMonths);

  await prisma.shop.update({
    where: { id: shopId },
    data: {
      isCertified: true,
      certifiedAt: new Date(),
      certificationExpiresAt: expiresAt,
    },
  });

  return expiresAt;
}

export async function revokeShopCertification(shopId: string) {
  await prisma.shop.update({
    where: { id: shopId },
    data: {
      isCertified: false,
      certificationExpiresAt: new Date(),
    },
  });
}

export async function assertFeaturedProductAllowed(input: {
  shopId: string;
  wantFeatured: boolean;
  currentlyFeatured?: boolean;
  productId?: string;
}) {
  if (!input.wantFeatured) return;

  const shop = await prisma.shop.findUnique({
    where: { id: input.shopId },
    select: { isCertified: true, certificationExpiresAt: true },
  });
  const max = maxFeaturedProducts(shop as ShopCertificationFields | null);
  const count = await prisma.shopProduct.count({
    where: {
      shopId: input.shopId,
      isFeatured: true,
      ...(input.productId ? { id: { not: input.productId } } : {}),
    },
  });

  if (count >= max) {
    const extra = isShopCurrentlyCertified(shop)
      ? ""
      : " Certifiez votre boutique (550 000 GNF) pour mettre jusqu’à 12 produits en vedette.";
    throw new Error(`Limite de produits vedettes atteinte (${max} maximum).${extra}`);
  }
}
