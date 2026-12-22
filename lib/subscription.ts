/**
 * Accès plateforme : gratuit, sans limite de boutiques.
 * Revenu Michevox = commission sur ventes (voir lib/wallet/constants).
 */

import { prisma } from "@/lib/prisma";
import { getPlatformCommissionPercent } from "@/lib/platform";

export type PlatformAccess = {
  /** Toujours gratuit */
  accessLabel: "free";
  maxShops: number;
  used: number;
  canCreate: boolean;
  commissionPercent: number;
};

const UNLIMITED_SHOPS = 9999;

/** Plus de blocage par formule d'abonnement. */
export async function assertCanCreateShop(userId: string) {
  const count = await prisma.shop.count({ where: { userId } });
  return {
    plan: "free" as const,
    max: UNLIMITED_SHOPS,
    count,
  };
}

export async function getShopQuota(userId: string): Promise<PlatformAccess> {
  const used = await prisma.shop.count({ where: { userId } });
  return {
    accessLabel: "free",
    maxShops: UNLIMITED_SHOPS,
    used,
    canCreate: true,
    commissionPercent: getPlatformCommissionPercent(),
  };
}

/** @deprecated Conservé pour compatibilité — toujours "free". */
export type SubscriptionPlan = "free";

export function normalizePlan(): SubscriptionPlan {
  return "free";
}

export function getMaxShopsForPlan() {
  return UNLIMITED_SHOPS;
}

/** Normalise un compte hérité d’anciennes formules payantes vers free. */
export async function ensureUserOnFreeAccess(userId: string): Promise<void> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { subscriptionPlan: true },
  });
  if (!user || user.subscriptionPlan === "free") return;
  await prisma.user.update({
    where: { id: userId },
    data: { subscriptionPlan: "free" },
  });
}
