import { prisma } from "@/lib/prisma";
import { sendWhatsAppTextMessage } from "@/lib/whatsapp";
import { getWhatsAppConfigStatus } from "@/lib/whatsapp-config";
import { shopPublicUrl } from "@/lib/shop-url";
import { formatCurrency } from "@/lib/utils";

const REMIND_AFTER_MS = 2 * 60 * 60 * 1000;

export type AbandonedItem = {
  productId: string;
  title: string;
  quantity: number;
  unitPrice: number | null;
};

export async function upsertAbandonedCart(input: {
  shopId: string;
  customerUserId: string;
  customerName: string;
  customerPhone: string | null;
  customerEmail: string | null;
  items: AbandonedItem[];
  subtotal: number;
}) {
  if (input.items.length === 0) {
    await prisma.shopAbandonedCart.updateMany({
      where: {
        shopId: input.shopId,
        customerUserId: input.customerUserId,
        recoveredAt: null,
      },
      data: { recoveredAt: new Date() },
    });
    return;
  }

  await prisma.shopAbandonedCart.upsert({
    where: {
      shopId_customerUserId: {
        shopId: input.shopId,
        customerUserId: input.customerUserId,
      },
    },
    create: {
      shopId: input.shopId,
      customerUserId: input.customerUserId,
      customerName: input.customerName,
      customerPhone: input.customerPhone,
      customerEmail: input.customerEmail,
      itemsJson: JSON.stringify(input.items),
      subtotal: input.subtotal,
      recoveredAt: null,
      reminderSentAt: null,
    },
    update: {
      customerName: input.customerName,
      customerPhone: input.customerPhone,
      customerEmail: input.customerEmail,
      itemsJson: JSON.stringify(input.items),
      subtotal: input.subtotal,
      recoveredAt: null,
    },
  });
}

export async function markCartRecovered(shopId: string, customerUserId: string) {
  await prisma.shopAbandonedCart.updateMany({
    where: { shopId, customerUserId, recoveredAt: null },
    data: { recoveredAt: new Date() },
  });
}

export async function processAbandonedCartReminders() {
  const cutoff = new Date(Date.now() - REMIND_AFTER_MS);
  const carts = await prisma.shopAbandonedCart.findMany({
    where: {
      recoveredAt: null,
      reminderSentAt: null,
      updatedAt: { lte: cutoff },
      subtotal: { gt: 0 },
    },
    include: { shop: { select: { id: true, name: true, slug: true, currency: true } } },
    take: 40,
  });

  let sent = 0;
  for (const cart of carts) {
    try {
      const cfg = await getWhatsAppConfigStatus(cart.shopId);
      const phone = cart.customerPhone?.replace(/[^\d]/g, "") ?? "";
      if (cfg.ready && phone.length >= 8) {
        const items = JSON.parse(cart.itemsJson) as AbandonedItem[];
        const titles = items
          .slice(0, 3)
          .map((i) => i.title)
          .join(", ");
        await sendWhatsAppTextMessage({
          to: phone,
          shopId: cart.shopId,
          body: `Bonjour ${cart.customerName}, votre panier chez ${cart.shop.name} vous attend (${formatCurrency(cart.subtotal, cart.shop.currency)} — ${titles}). Finalisez ici : ${shopPublicUrl(cart.shop.slug)}`,
        });
        sent += 1;
      }
    } catch (error) {
      console.warn("[abandoned-cart] relance", error);
    }
    await prisma.shopAbandonedCart.update({
      where: { id: cart.id },
      data: { reminderSentAt: new Date() },
    });
  }

  return { scanned: carts.length, sent };
}
