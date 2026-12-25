import { prisma } from "@/lib/prisma";

export type CouponPreview = {
  code: string;
  discountType: string;
  discountValue: number;
  discountAmount: number;
  firstOrderOnly: boolean;
};

export async function previewCoupon(input: {
  shopId: string;
  code: string;
  subtotal: number;
  customerUserId?: string | null;
}): Promise<{ ok: true; coupon: CouponPreview } | { ok: false; error: string }> {
  const code = input.code.trim().toUpperCase();
  if (!code) return { ok: false, error: "Code promo requis" };

  const coupon = await prisma.shopCoupon.findUnique({
    where: { shopId_code: { shopId: input.shopId, code } },
  });
  if (!coupon || !coupon.isActive) {
    return { ok: false, error: "Code promo invalide" };
  }
  if (coupon.expiresAt && coupon.expiresAt.getTime() < Date.now()) {
    return { ok: false, error: "Ce code a expiré" };
  }
  if (coupon.maxUses != null && coupon.usedCount >= coupon.maxUses) {
    return { ok: false, error: "Ce code n'est plus disponible" };
  }
  if (coupon.minAmount != null && input.subtotal < coupon.minAmount) {
    return {
      ok: false,
      error: `Montant minimum : ${coupon.minAmount}`,
    };
  }
  if (coupon.firstOrderOnly && input.customerUserId) {
    const previous = await prisma.shopOrder.count({
      where: {
        shopId: input.shopId,
        customerUserId: input.customerUserId,
        paymentStatus: { in: ["paid", "free"] },
      },
    });
    if (previous > 0) {
      return { ok: false, error: "Ce code est réservé à la première commande" };
    }
  }

  const discountAmount = computeDiscount(coupon.discountType, coupon.discountValue, input.subtotal);
  if (discountAmount <= 0) {
    return { ok: false, error: "Aucune réduction applicable" };
  }

  return {
    ok: true,
    coupon: {
      code: coupon.code,
      discountType: coupon.discountType,
      discountValue: coupon.discountValue,
      discountAmount,
      firstOrderOnly: coupon.firstOrderOnly,
    },
  };
}

export function computeDiscount(type: string, value: number, subtotal: number) {
  if (subtotal <= 0) return 0;
  const raw = type === "fixed" ? value : (subtotal * value) / 100;
  return Math.min(Math.max(0, Math.round(raw)), subtotal);
}

export async function incrementCouponUse(shopId: string, code: string) {
  await prisma.shopCoupon.updateMany({
    where: { shopId, code: code.toUpperCase() },
    data: { usedCount: { increment: 1 } },
  });
}
