import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUserFromCookie } from "@/lib/current-user";
import { getAccountOwnerId } from "@/lib/account";
import {
  getTemplateById,
  isAllowedTemplateId,
  TEMPLATE_PRICE_GNF,
} from "@/lib/storefront/templates";
import { userOwnsTemplate } from "@/lib/storefront/template-access";
import { createLengoPayCheckout, isLengoPayEnabled } from "@/lib/lengopay";

const schema = z.object({
  shopId: z.string().min(1),
  templateId: z.string().min(1),
});

export async function POST(request: Request) {
  const user = await getCurrentUserFromCookie();
  if (!user) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Données invalides" }, { status: 400 });
    }

    const { shopId, templateId } = parsed.data;

    if (!isAllowedTemplateId(templateId)) {
      return NextResponse.json({ error: "Modèle introuvable" }, { status: 404 });
    }

    const template = getTemplateById(templateId);
    if (!template) {
      return NextResponse.json({ error: "Modèle introuvable" }, { status: 404 });
    }
    if (template.isFree) {
      return NextResponse.json({ error: "Ce modèle est gratuit" }, { status: 400 });
    }

    const ownerId = await getAccountOwnerId(user.userId);
    const shop = await prisma.shop.findFirst({
      where: { id: shopId, userId: ownerId },
    });
    if (!shop) {
      return NextResponse.json({ error: "Boutique introuvable" }, { status: 404 });
    }

    if (await userOwnsTemplate(shopId, templateId)) {
      return NextResponse.json({
        alreadyOwned: true,
        message: "Vous possédez déjà ce modèle.",
      });
    }

    if (!isLengoPayEnabled()) {
      return NextResponse.json(
        {
          error:
            "Paiement LengoPay indisponible. Vérifiez LENGOPAY_LICENSE_KEY et LENGOPAY_WEBSITE_ID (Mode développeur).",
        },
        { status: 503 }
      );
    }

    const purchase = await prisma.shopTemplatePurchase.upsert({
      where: { shopId_templateId: { shopId, templateId } },
      create: {
        shopId,
        userId: ownerId,
        templateId,
        amount: TEMPLATE_PRICE_GNF,
        currency: "GNF",
        paymentStatus: "pending",
        paymentProvider: "lengopay",
      },
      update: {
        amount: TEMPLATE_PRICE_GNF,
        paymentStatus: "pending",
        purchasedAt: null,
        paymentProvider: "lengopay",
      },
    });

    const appBase = process.env.APP_BASE_URL ?? "http://localhost:3000";
    const lengoRef = `tpl-${purchase.id}`;

    const checkout = await createLengoPayCheckout({
      orderId: lengoRef,
      amount: TEMPLATE_PRICE_GNF,
      currency: "GNF",
      country: shop.country || "GN",
      merchantId: shop.lengoPayMerchantId ?? undefined,
      returnUrl: `${appBase}/dashboard/shop?template_paid=${templateId}&shopId=${shopId}&purchaseId=${purchase.id}`,
      failureUrl: `${appBase}/dashboard/shop?template_failed=1&shopId=${shopId}`,
      callbackUrl:
        process.env.LENGOPAY_WEBHOOK_URL ??
        `${appBase}/api/payments/lengopay/webhook`,
    });

    await prisma.shopTemplatePurchase.update({
      where: { id: purchase.id },
      data: {
        paymentReference: checkout.paymentReference,
        paymentCheckoutUrl: checkout.checkoutUrl,
      },
    });

    return NextResponse.json({
      checkoutUrl: checkout.checkoutUrl,
      paymentUrl: checkout.checkoutUrl,
      purchaseId: purchase.id,
      amount: TEMPLATE_PRICE_GNF,
      currency: "GNF",
      templateName: template.name,
      provider: "lengopay",
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Erreur serveur";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
