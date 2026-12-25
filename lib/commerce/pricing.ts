export function isFlashSaleActive(promoEndsAt: Date | string | null | undefined) {
  if (!promoEndsAt) return true;
  const ends = typeof promoEndsAt === "string" ? new Date(promoEndsAt) : promoEndsAt;
  return ends.getTime() > Date.now();
}

export function effectiveUnitPrice(product: {
  status: string;
  price: number | null;
  promoPrice: number | null;
  promoEndsAt?: Date | string | null;
}): number | null {
  if (product.status === "free") return null;
  const promoLive =
    product.promoPrice != null &&
    product.price != null &&
    product.promoPrice < product.price &&
    isFlashSaleActive(product.promoEndsAt);
  if (promoLive) return product.promoPrice;
  return product.price ?? 0;
}
