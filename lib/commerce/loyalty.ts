import { prisma } from "@/lib/prisma";

/** 1 point pour 1 000 d'achat. 1 point = 10 de réduction. */
export const LOYALTY_SPEND_PER_POINT = 1000;
export const LOYALTY_POINT_VALUE = 10;
export const LOYALTY_MAX_ORDER_SHARE = 0.5;

export function pointsEarnedFromAmount(amount: number) {
  if (amount <= 0) return 0;
  return Math.floor(amount / LOYALTY_SPEND_PER_POINT);
}

export function maxRedeemablePoints(subtotal: number, balance: number) {
  const capByShare = Math.floor((subtotal * LOYALTY_MAX_ORDER_SHARE) / LOYALTY_POINT_VALUE);
  return Math.max(0, Math.min(balance, capByShare));
}

export function discountFromPoints(points: number) {
  return Math.max(0, points * LOYALTY_POINT_VALUE);
}

export async function getLoyaltyBalance(shopId: string, customerUserId: string) {
  const account = await prisma.shopLoyaltyAccount.findUnique({
    where: { shopId_customerUserId: { shopId, customerUserId } },
  });
  return account?.points ?? 0;
}

export async function earnLoyaltyPoints(input: {
  shopId: string;
  customerUserId: string;
  amount: number;
}) {
  const earned = pointsEarnedFromAmount(input.amount);
  if (earned <= 0) return 0;

  await prisma.shopLoyaltyAccount.upsert({
    where: {
      shopId_customerUserId: {
        shopId: input.shopId,
        customerUserId: input.customerUserId,
      },
    },
    create: {
      shopId: input.shopId,
      customerUserId: input.customerUserId,
      points: earned,
    },
    update: { points: { increment: earned } },
  });
  return earned;
}

export async function redeemLoyaltyPoints(input: {
  shopId: string;
  customerUserId: string;
  points: number;
}) {
  if (input.points <= 0) return 0;
  const account = await prisma.shopLoyaltyAccount.findUnique({
    where: {
      shopId_customerUserId: {
        shopId: input.shopId,
        customerUserId: input.customerUserId,
      },
    },
  });
  const available = account?.points ?? 0;
  const use = Math.min(available, input.points);
  if (use <= 0) return 0;

  await prisma.shopLoyaltyAccount.update({
    where: { id: account!.id },
    data: { points: { decrement: use } },
  });
  return use;
}
