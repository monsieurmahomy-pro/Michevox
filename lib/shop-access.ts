import { prisma } from "@/lib/prisma";
import { getAccountOwnerId } from "@/lib/account";

export async function getOwnedShop(userId: string, shopId: string) {
  const ownerId = await getAccountOwnerId(userId);
  return prisma.shop.findFirst({
    where: { id: shopId, userId: ownerId },
  });
}

export async function requireOwnedShop(userId: string, shopId: string) {
  const shop = await getOwnedShop(userId, shopId);
  if (!shop) throw new Error("Boutique introuvable");
  return shop;
}

export function slugify(value: string) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}
