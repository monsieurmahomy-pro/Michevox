import { prisma } from "@/lib/prisma";

export async function oftenBoughtProductIds(shopId: string, productId: string, take = 4) {
  const recentItems = await prisma.shopOrderItem.findMany({
    where: {
      order: { shopId, paymentStatus: { in: ["paid", "free"] } },
      productId,
    },
    select: { orderId: true },
    take: 80,
    orderBy: { id: "desc" },
  });

  const orderIds = recentItems.map((i) => i.orderId);
  if (orderIds.length === 0) return [];

  const companions = await prisma.shopOrderItem.groupBy({
    by: ["productId"],
    where: {
      orderId: { in: orderIds },
      productId: { not: productId },
    },
    _count: { productId: true },
    orderBy: { _count: { productId: "desc" } },
    take,
  });

  return companions.map((c) => c.productId);
}

export async function notifyLowStockIfNeeded(input: {
  shopId: string;
  productId: string;
  title: string;
}) {
  const product = await prisma.shopProduct.findUnique({
    where: { id: input.productId },
    select: { stock: true, shop: { select: { userId: true, whatsappPhone: true } } },
  });
  if (!product || product.stock == null || product.stock > 3) return;

  const { notifyShopOwner } = await import("@/lib/notifications");
  await notifyShopOwner(input.shopId, {
    type: "stock",
    title: product.stock <= 0 ? `Rupture : ${input.title}` : `Stock bas : ${input.title}`,
    body:
      product.stock <= 0
        ? "Plus aucune pièce en stock."
        : `Plus que ${product.stock} pièce(s). Réapprovisionnez pour ne pas perdre de ventes.`,
    href: "/dashboard/shop",
    metadata: { productId: input.productId, stock: product.stock },
  });

  try {
    const { getWhatsAppConfigStatus } = await import("@/lib/whatsapp-config");
    const { sendWhatsAppTextMessage } = await import("@/lib/whatsapp");
    const cfg = await getWhatsAppConfigStatus(input.shopId);
    const phone = product.shop.whatsappPhone?.replace(/[^\d]/g, "") ?? "";
    if (cfg.ready && phone.length >= 8) {
      await sendWhatsAppTextMessage({
        to: phone,
        shopId: input.shopId,
        body: `Michevox — ${product.stock <= 0 ? "rupture" : `stock bas (${product.stock})`} : ${input.title}`,
      });
    }
  } catch {
    /* relance vendeur non bloquante */
  }
}
