import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { createLengoPayCheckout, isLengoPayEnabled } from "@/lib/lengopay";
import { generateDeliveryConfirmToken } from "@/lib/delivery-token";
import { resolveDeliveryZone } from "@/lib/delivery-policy";
import { signPaymentSyncToken } from "@/lib/payment-sync-token";
import { getCurrentUserFromCookie } from "@/lib/current-user";
import { requireShopCustomer, syncContactFromOrder } from "@/lib/shop-customer-service";
import { shopPublicUrl } from "@/lib/shop-url";
import { getRequestIp, rateLimit } from "@/lib/rate-limit";
import { notifyNewShopOrder } from "@/lib/order-notify";
import { effectiveUnitPrice } from "@/lib/commerce/pricing";
import { incrementCouponUse, previewCoupon } from "@/lib/commerce/coupons";
import {
  discountFromPoints,
  getLoyaltyBalance,
  maxRedeemablePoints,
  earnLoyaltyPoints,
  redeemLoyaltyPoints,
} from "@/lib/commerce/loyalty";
import { markCartRecovered } from "@/lib/commerce/abandoned-cart";
import { notifyLowStockIfNeeded } from "@/lib/commerce/often-bought";

const createOrderSchema = z.object({
  customerName: z.string().min(2),
  customerPhone: z.string().min(6),
  customerEmail: z.string().email().optional().or(z.literal("")),
  deliveryCity: z.string().min(2),
  deliveryAddress: z.string().optional().or(z.literal("")),
  notes: z.string().optional().or(z.literal("")),
  acceptTerms: z.literal(true, {
    errorMap: () => ({ message: "Vous devez accepter les conditions de vente et livraison" }),
  }),
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        variantId: z.string().min(1).optional().nullable(),
        quantity: z.number().int().min(1).max(50),
      })
    )
    .min(1),
  couponCode: z.string().max(24).optional().or(z.literal("")),
  redeemPoints: z.number().int().min(0).max(100000).optional(),
});

export async function POST(
  request: Request,
  { params }: { params: { slug: string } }
) {
  const limited = rateLimit(
    `shop-order:${params.slug}:${getRequestIp(request)}`,
    10,
    15 * 60 * 1000
  );
  if (!limited.ok) {
    return NextResponse.json(
      { error: "Trop de commandes. Réessayez dans quelques minutes." },
      { status: 429, headers: { "Retry-After": String(limited.retryAfter) } }
    );
  }

  try {
    const body = await request.json();
    const parsed = createOrderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Données invalides" }, { status: 400 });
    }

    const shop = await prisma.shop.findUnique({
      where: { slug: params.slug.toLowerCase() },
      include: {
        products: {
          where: { isPublished: true },
          select: {
            id: true,
            title: true,
            status: true,
            price: true,
            promoPrice: true,
            promoEndsAt: true,
            stock: true,
            hasVariants: true,
            variants: {
              where: { isActive: true },
              select: { id: true, size: true, color: true, sku: true, stock: true },
            },
          },
        },
      },
    });

    if (!shop || !shop.isPublished || shop.isSuspended) {
      return NextResponse.json(
        { error: shop?.isSuspended ? "Boutique suspendue" : "Boutique introuvable" },
        { status: 404 }
      );
    }

    const session = await getCurrentUserFromCookie();
    if (!session) {
      return NextResponse.json(
        { error: "Connectez-vous ou créez un compte client sur cette boutique pour commander." },
        { status: 401 }
      );
    }

    let customerUserId = session.userId;
    let customerName = parsed.data.customerName.trim();
    let customerPhone = parsed.data.customerPhone.trim();
    let customerEmail = parsed.data.customerEmail?.trim() || null;

    try {
      const { membership } = await requireShopCustomer(session.userId, params.slug);
      customerUserId = membership.userId;
      customerName = membership.user.name;
      customerPhone = membership.user.phone ?? customerPhone;
      customerEmail = membership.user.email;
    } catch {
      return NextResponse.json(
        { error: "Inscrivez-vous sur cette boutique avant de passer commande." },
        { status: 403 }
      );
    }

    await syncContactFromOrder({
      shopId: shop.id,
      shopOwnerUserId: shop.userId,
      customerUserId,
      customerName,
      customerPhone,
      customerEmail,
      deliveryCity: parsed.data.deliveryCity.trim(),
    });

    const productMap = new Map(shop.products.map((p) => [p.id, p]));
    let totalAmount = 0;

    const orderItemsData = parsed.data.items.map((item) => {
      const product = productMap.get(item.productId);
      if (!product) {
        throw new Error("Produit introuvable dans cette boutique");
      }
      const variant =
        product.hasVariants || product.variants.length > 0
          ? product.variants.find((v) => v.id === item.variantId)
          : null;
      if ((product.hasVariants || product.variants.length > 0) && !variant) {
        throw new Error(`Choisissez une taille / couleur pour "${product.title}"`);
      }
      const stock = variant ? variant.stock : product.stock;
      if (stock !== null && stock !== undefined && stock < item.quantity) {
        throw new Error(`Stock insuffisant pour "${product.title}"`);
      }

      const unitPrice = effectiveUnitPrice(product);
      const lineTotal = unitPrice === null ? null : unitPrice * item.quantity;
      if (lineTotal) totalAmount += lineTotal;

      const option = [variant?.size, variant?.color].filter(Boolean).join(" · ");
      return {
        productId: product.id,
        variantId: variant?.id ?? null,
        titleSnapshot: option ? `${product.title} (${option})` : product.title,
        sizeSnapshot: variant?.size || null,
        colorSnapshot: variant?.color || null,
        skuSnapshot: variant?.sku || null,
        unitPrice,
        quantity: item.quantity,
        lineTotal,
      };
    });

    let discountAmount = 0;
    let couponCode: string | null = null;
    const code = parsed.data.couponCode?.trim();
    if (code) {
      const preview = await previewCoupon({
        shopId: shop.id,
        code,
        subtotal: totalAmount,
        customerUserId,
      });
      if (!preview.ok) {
        return NextResponse.json({ error: preview.error }, { status: 400 });
      }
      discountAmount += preview.coupon.discountAmount;
      couponCode = preview.coupon.code;
    }

    let pointsUsed = 0;
    const wantPoints = parsed.data.redeemPoints ?? 0;
    if (wantPoints > 0) {
      const balance = await getLoyaltyBalance(shop.id, customerUserId);
      const afterCoupon = Math.max(0, totalAmount - discountAmount);
      const allowed = maxRedeemablePoints(afterCoupon, balance);
      pointsUsed = Math.min(wantPoints, allowed);
      discountAmount += discountFromPoints(pointsUsed);
    }
    discountAmount = Math.min(discountAmount, totalAmount);
    const payableTotal = Math.max(0, totalAmount - discountAmount);

    const deliveryConfirmToken = generateDeliveryConfirmToken();
    const appBaseUrl = process.env.APP_BASE_URL ?? "http://localhost:3000";
    const deliveryCity = parsed.data.deliveryCity.trim();
    const deliveryZone = resolveDeliveryZone(
      deliveryCity,
      parsed.data.deliveryAddress || parsed.data.notes
    );

    const order = await prisma.shopOrder.create({
      data: {
        shopId: shop.id,
        customerUserId,
        customerName,
        customerPhone,
        customerEmail,
        deliveryCity,
        deliveryAddress: parsed.data.deliveryAddress?.trim() || null,
        deliveryZone,
        notes: parsed.data.notes?.trim() || null,
        paymentStatus: payableTotal > 0 ? "pending" : "free",
        totalAmount: payableTotal,
        discountAmount,
        couponCode,
        currency: shop.currency,
        deliveryConfirmToken,
        items: { create: orderItemsData },
      },
      include: { items: true },
    });

    const confirmDeliveryUrl = `${appBaseUrl}/order/confirm/${deliveryConfirmToken}`;

    // Decrement stock
    if (couponCode) {
      await incrementCouponUse(shop.id, couponCode);
    }
    if (pointsUsed > 0) {
      await redeemLoyaltyPoints({
        shopId: shop.id,
        customerUserId,
        points: pointsUsed,
      });
    }
    await markCartRecovered(shop.id, customerUserId);

    for (const item of parsed.data.items) {
      const product = productMap.get(item.productId);
      const variant = product?.variants.find((v) => v.id === item.variantId);
      if (variant?.stock !== null && variant?.stock !== undefined) {
        await prisma.shopProductVariant.update({
          where: { id: variant.id },
          data: { stock: { decrement: item.quantity } },
        });
      } else if (product?.stock !== null && product?.stock !== undefined) {
        await prisma.shopProduct.update({
          where: { id: item.productId },
          data: { stock: { decrement: item.quantity } },
        });
      }
      if (product) {
        void notifyLowStockIfNeeded({
          shopId: shop.id,
          productId: item.productId,
          title: product.title,
        });
      }
    }

    let checkoutUrl: string | null = null;
    if (payableTotal > 0 && isLengoPayEnabled()) {
      const syncToken = signPaymentSyncToken(order.id);
      const checkout = await createLengoPayCheckout({
        orderId: order.id,
        amount: payableTotal,
        currency: shop.currency,
        country: shop.country || "GN",
        merchantId: shop.lengoPayMerchantId ?? undefined,
        returnUrl: shopPublicUrl(shop.slug, "/", `?order=${order.id}&paid=1&sync=${syncToken}`),
        failureUrl: shopPublicUrl(shop.slug, "/", "?payment=failed"),
        callbackUrl: `${appBaseUrl}/api/payments/lengopay/webhook`,
      });

      checkoutUrl = checkout.checkoutUrl;
      await prisma.shopOrder.update({
        where: { id: order.id },
        data: {
          paymentProvider: "lengopay",
          paymentReference: checkout.paymentReference,
          paymentCheckoutUrl: checkout.checkoutUrl,
        },
      });
    }

    const itemSummary = order.items
      .map((item) => `${item.quantity}× ${item.titleSnapshot}`)
      .join("\n");

    if (payableTotal === 0) {
      void earnLoyaltyPoints({
        shopId: shop.id,
        customerUserId,
        amount: totalAmount,
      });
    }

    void notifyNewShopOrder({
      shopId: shop.id,
      shopName: shop.name,
      shopSlug: shop.slug,
      ownerUserId: shop.userId,
      whatsappPhone: shop.whatsappPhone,
      orderId: order.id,
      customerName,
      customerPhone,
      customerEmail,
      totalAmount: payableTotal,
      currency: shop.currency,
      itemSummary,
      paid: payableTotal === 0,
    }).catch((error) => console.error("[orders] notify", error));

    return NextResponse.json(
      { order, checkoutUrl, confirmDeliveryUrl },
      { status: 201 }
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "Erreur serveur";
    const clientSafe = /stock insuffisant|produit introuvable/i.test(message);
    return NextResponse.json(
      { error: clientSafe ? message : "Erreur serveur" },
      { status: clientSafe ? 400 : 500 }
    );
  }
}
