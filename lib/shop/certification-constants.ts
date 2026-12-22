export const CERTIFICATION_PRICE_GNF = 550_000;
export const CERTIFICATION_DURATION_MONTHS = 12;
export const CERTIFICATION_CURRENCY = "GNF";
export const MAX_FEATURED_STANDARD = 2;
export const MAX_FEATURED_CERTIFIED = 12;

export const CERTIFIED_PRIVILEGES = [
  "Badge Boutique certifiée sur le Marketplace, l’annuaire et la vitrine",
  "Produits mis en avant en tête du catalogue Marketplace",
  "Priorité dans l’annuaire Boutiques",
  `Jusqu’à ${MAX_FEATURED_CERTIFIED} produits vedettes (contre ${MAX_FEATURED_STANDARD} sans certification)`,
  "Bandeau de confiance acheteur sur la vitrine",
  "Meilleure visibilité algorithmique auprès des clients",
] as const;

export type ShopCertificationFields = {
  isCertified: boolean;
  certificationExpiresAt: Date | null;
};

export function isShopCurrentlyCertified(shop: ShopCertificationFields | null | undefined) {
  if (!shop?.isCertified) return false;
  if (!shop.certificationExpiresAt) return true;
  return shop.certificationExpiresAt.getTime() > Date.now();
}

export function certifiedShopWhere() {
  return {
    isCertified: true,
    OR: [{ certificationExpiresAt: null }, { certificationExpiresAt: { gt: new Date() } }],
  };
}

export function maxFeaturedProducts(shop: ShopCertificationFields | null | undefined) {
  return isShopCurrentlyCertified(shop) ? MAX_FEATURED_CERTIFIED : MAX_FEATURED_STANDARD;
}
