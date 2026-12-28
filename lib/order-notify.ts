import { prisma } from "@/lib/prisma";
import { notifyShopOwner } from "@/lib/notifications";
import {
  isEmailConfigured,
  newOrderCustomerEmailHtml,
  newOrderOwnerEmailHtml,
  sendEmail,
} from "@/lib/email";
import { getWhatsAppConfigStatus } from "@/lib/whatsapp-config";
import { sendWhatsAppTextMessage } from "@/lib/whatsapp";
import { platformUrl, shopPublicUrl } from "@/lib/shop-url";
import { formatCurrency } from "@/lib/utils";

type NewOrderNotifyInput = {
  shopId: string;
  shopName: string;
  shopSlug: string;
  ownerUserId: string;
  whatsappPhone: string | null;
  orderId: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string | null;
  totalAmount: number;
  currency: string;
  itemSummary: string;
  paid?: boolean;
};

export async function notifyNewShopOrder(input: NewOrderNotifyInput) {
  try {
    const totalLabel = formatCurrency(input.totalAmount, input.currency);
    const shortId = input.orderId.slice(0, 8).toUpperCase();
    const dashboardUrl = platformUrl("/dashboard/shop");
    const shopUrl = shopPublicUrl(input.shopSlug);
    const paid = Boolean(input.paid);
    const title = paid
      ? `Commande payée #${shortId} — à livrer`
      : `Nouvelle commande #${shortId}`;
    const waIntro = paid
      ? `Michevox — commande PAYÉE #${shortId} chez ${input.shopName}. Livrez dès maintenant.`
      : `Michevox — nouvelle commande #${shortId} chez ${input.shopName}.`;

    try {
      await notifyShopOwner(input.shopId, {
        type: "order",
        title,
        body: `${input.customerName} · ${totalLabel}`,
        href: "/dashboard/shop",
        metadata: { orderId: input.orderId, paid },
      });
    } catch (error) {
      console.error("[order-notify] notification interne", error);
    }

    if (isEmailConfigured()) {
      const owner = await prisma.user.findUnique({
        where: { id: input.ownerUserId },
        select: { email: true, name: true },
      });
      if (owner?.email) {
        await sendEmail({
          to: owner.email,
          subject: `Nouvelle commande #${shortId} — ${input.shopName}`,
          html: newOrderOwnerEmailHtml({
            shopName: input.shopName,
            customerName: input.customerName,
            totalLabel,
            itemSummary: input.itemSummary,
            dashboardUrl,
          }),
          text: `Nouvelle commande ${totalLabel} de ${input.customerName}. ${dashboardUrl}`,
        });
      }

      if (input.customerEmail) {
        await sendEmail({
          to: input.customerEmail,
          subject: `Votre commande chez ${input.shopName}`,
          html: newOrderCustomerEmailHtml({
            shopName: input.shopName,
            totalLabel,
            itemSummary: input.itemSummary,
            shopUrl,
          }),
          text: `Merci pour votre commande chez ${input.shopName} (${totalLabel}). ${shopUrl}`,
        });
      }
    }

    try {
      if (!paid) return;
      const cfg = await getWhatsAppConfigStatus(input.shopId);
      const sellerPhone = input.whatsappPhone?.replace(/[^\d]/g, "") ?? "";
      if (cfg.ready && sellerPhone.length >= 8) {
        await sendWhatsAppTextMessage({
          to: sellerPhone,
          shopId: input.shopId,
          body: `${waIntro}\nClient : ${input.customerName} (${input.customerPhone})\nMontant : ${totalLabel}\n${input.itemSummary}\n${dashboardUrl}`,
        });
      }
    } catch (error) {
      console.warn("[order-notify] WhatsApp vendeur non envoyé", error);
    }
  } catch (error) {
    console.error("[order-notify]", error);
  }
}

export async function notifyPaidShopOrder(orderId: string) {
  const order = await prisma.shopOrder.findUnique({
    where: { id: orderId },
    include: {
      shop: {
        select: {
          id: true,
          name: true,
          slug: true,
          userId: true,
          whatsappPhone: true,
          currency: true,
        },
      },
      items: true,
    },
  });
  if (!order?.shop) return;

  const itemSummary = order.items
    .map((item) => {
      const opt = [item.sizeSnapshot, item.colorSnapshot].filter(Boolean).join(" / ");
      return `${item.quantity}× ${item.titleSnapshot}${opt ? ` (${opt})` : ""}`;
    })
    .join("\n");

  await notifyNewShopOrder({
    shopId: order.shop.id,
    shopName: order.shop.name,
    shopSlug: order.shop.slug,
    ownerUserId: order.shop.userId,
    whatsappPhone: order.shop.whatsappPhone,
    orderId: order.id,
    customerName: order.customerName,
    customerPhone: order.customerPhone,
    customerEmail: order.customerEmail,
    totalAmount: order.totalAmount,
    currency: order.currency || order.shop.currency,
    itemSummary,
    paid: true,
  });
}
