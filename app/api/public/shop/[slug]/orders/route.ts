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
        quantity: z.number().int().min(1).max(50),
      })
    )
    .min(1),
});

export async function POST(
  request: Request,
  { params }: { params: { slug: string } }
) {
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
            stock: true,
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
      if (product.stock !== null && product.stock < item.quantity) {
        throw new Error(`Stock insuffisant pour "${product.title}"`);
      }

      const unitPrice =
        product.status === "free"
          ? null
          : product.promoPrice ?? product.price ?? 0;
      const lineTotal = unitPrice === null ? null : unitPrice * item.quantity;
      if (lineTotal) totalAmount += lineTotal;

      return {
        productId: product.id,
        titleSnapshot: product.title,
        unitPrice,
        quantity: item.quantity,
        lineTotal,
      };
    });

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
        paymentStatus: totalAmount > 0 ? "pending" : "free",
        totalAmount,
        currency: shop.currency,
        deliveryConfirmToken,
        items: { create: orderItemsData },
      },
      include: { items: true },
    });

    const confirmDeliveryUrl = `${appBaseUrl}/order/confirm/${deliveryConfirmToken}`;

    // Decrement stock
    for (const item of parsed.data.items) {
      const product = productMap.get(item.productId);
      if (product?.stock !== null && product?.stock !== undefined) {
        await prisma.shopProduct.update({
          where: { id: item.productId },
          data: { stock: { decrement: item.quantity } },
        });
      }
    }

    let checkoutUrl: string | null = null;
    if (totalAmount > 0 && isLengoPayEnabled()) {
      const syncToken = signPaymentSyncToken(order.id);
      const checkout = await createLengoPayCheckout({
        orderId: order.id,
        amount: totalAmount,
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

    return NextResponse.json(
      { order, checkoutUrl, confirmDeliveryUrl },
      { status: 201 }
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "Erreur serveur";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
