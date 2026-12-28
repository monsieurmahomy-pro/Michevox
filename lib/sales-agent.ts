import { prisma } from "@/lib/prisma";
import { sendWhatsAppTextMessage } from "@/lib/whatsapp";
import { getWhatsAppConfigStatus } from "@/lib/whatsapp-config";
import { shopPublicUrl } from "@/lib/shop-url";
import { formatCurrency } from "@/lib/utils";
import { isFlashSaleActive } from "@/lib/commerce/pricing";
import { prospectingAngle } from "@/lib/shop-verticals";
import { callOpenAiChat, isOpenAiConfigured } from "@/lib/openai-client";

const MAX_PROMO_CUSTOMERS = 40;
const MAX_PROSPECTS_PER_SHOP = 12;
const PROSPECT_COOLDOWN_MS = 5 * 24 * 60 * 60 * 1000;

async function sendIfReady(shopId: string, phone: string, body: string) {
  const cfg = await getWhatsAppConfigStatus(shopId);
  const to = phone.replace(/[^\d]/g, "");
  if (!cfg.ready || to.length < 8) return false;
  await sendWhatsAppTextMessage({ to, shopId, body });
  return true;
}

export async function processPromoRelances() {
  const products = await prisma.shopProduct.findMany({
    where: {
      isPublished: true,
      promoPrice: { not: null },
      promoAnnouncedAt: null,
      shop: { isPublished: true, isSuspended: false },
    },
    include: {
      shop: {
        select: {
          id: true,
          name: true,
          slug: true,
          currency: true,
          businessCategory: true,
        },
      },
    },
    take: 25,
  });

  let announced = 0;
  let sent = 0;

  for (const product of products) {
    if (
      product.promoPrice == null ||
      product.price == null ||
      product.promoPrice >= product.price ||
      !isFlashSaleActive(product.promoEndsAt)
    ) {
      continue;
    }

    const customers = await prisma.shopCustomer.findMany({
      where: { shopId: product.shopId },
      include: { user: { select: { name: true, phone: true } } },
      take: MAX_PROMO_CUSTOMERS,
    });

    const priceLabel = formatCurrency(product.promoPrice, product.shop.currency);
    const url = shopPublicUrl(product.shop.slug, `/produit/${product.id}`);

    for (const customer of customers) {
      const phone = customer.user.phone ?? "";
      try {
        const ok = await sendIfReady(
          product.shopId,
          phone,
          `Bonjour ${customer.user.name.split(" ")[0]}, ${product.title} est en promo chez ${product.shop.name} : ${priceLabel}. Commandez ici : ${url}`
        );
        if (ok) sent += 1;
      } catch (error) {
        console.warn("[sales-agent] promo WA", error);
      }
    }

    await prisma.shopProduct.update({
      where: { id: product.id },
      data: { promoAnnouncedAt: new Date() },
    });
    announced += 1;
  }

  return { scanned: products.length, announced, sent };
}

export async function processAutopilotProspecting() {
  const shops = await prisma.shop.findMany({
    where: { aiAutopilot: true, isPublished: true, isSuspended: false },
    select: {
      id: true,
      name: true,
      slug: true,
      userId: true,
      businessCategory: true,
    },
    take: 20,
  });

  const cutoff = new Date(Date.now() - PROSPECT_COOLDOWN_MS);
  let messaged = 0;

  for (const shop of shops) {
    const prospects = await prisma.contact.findMany({
      where: {
        shopId: shop.id,
        userId: shop.userId,
        stage: { in: ["new", "contacted", "qualified"] },
        lastContact: { lte: cutoff },
        phone: { not: "" },
      },
      take: MAX_PROSPECTS_PER_SHOP,
      orderBy: { lastContact: "asc" },
    });

    if (prospects.length === 0) continue;

    const angle = prospectingAngle(shop.businessCategory);
    const url = shopPublicUrl(shop.slug);
    let template =
      `Bonjour {prenom}, ici ${shop.name} sur Michevox. On a pensé à vous pour nos ${angle}. Découvrez la boutique : ${url}`;

    if (isOpenAiConfigured()) {
      const ai = await callOpenAiChat({
        model: "gpt-4o-mini",
        maxTokens: 180,
        temperature: 0.6,
        timeoutMs: 20_000,
        messages: [
          {
            role: "system",
            content:
              "Tu rédiges un SMS/WhatsApp court (max 320 caractères) en français africain poli, sans emoji excessif, sans promesse mensongère. Placeholders autorisés : {prenom}.",
          },
          {
            role: "user",
            content: `Boutique : ${shop.name}. Catégorie : ${angle}. Lien : ${url}. Relance un prospect qui connaît déjà la boutique.`,
          },
        ],
      });
      if (ai.ok && ai.text.trim().length > 20) {
        template = ai.text.trim().slice(0, 500);
      }
    }

    for (const prospect of prospects) {
      const prenom = prospect.name.split(" ")[0] || "bonjour";
      const body = template.split("{prenom}").join(prenom);
      try {
        const ok = await sendIfReady(shop.id, prospect.phone, body);
        if (ok) {
          messaged += 1;
          await prisma.contact.update({
            where: { id: prospect.id },
            data: {
              lastContact: new Date(),
              stage: prospect.stage === "new" ? "contacted" : prospect.stage,
              tags: prospect.tags.includes("relance-ia")
                ? prospect.tags
                : [prospect.tags, "relance-ia"].filter(Boolean).join(","),
            },
          });
        }
      } catch (error) {
        console.warn("[sales-agent] prospect WA", error);
      }
    }
  }

  return { shops: shops.length, messaged };
}
