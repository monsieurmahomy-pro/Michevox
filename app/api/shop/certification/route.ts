import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUserFromCookie } from "@/lib/current-user";
import { getAccountOwnerId, isPermissionDenied, requirePermission } from "@/lib/account";
import { requireOwnedShop } from "@/lib/shop-access";
import { createLengoPayCheckout, isLengoPayEnabled } from "@/lib/lengopay";
import {
  CERTIFICATION_CURRENCY,
  CERTIFICATION_DURATION_MONTHS,
  CERTIFICATION_PRICE_GNF,
  CERTIFIED_PRIVILEGES,
  isShopCurrentlyCertified,
} from "@/lib/shop/certification-constants";

const postSchema = z.object({
  shopId: z.string().min(1),
});

export async function GET(request: Request) {
  const user = await getCurrentUserFromCookie();
  if (!user) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });

  try {
    await requirePermission(user.userId, "shop");
  } catch (error) {
    if (isPermissionDenied(error)) {
      return NextResponse.json({ error: "Permission boutique requise" }, { status: 403 });
    }
    throw error;
  }

  const shopId = new URL(request.url).searchParams.get("shopId");
  if (!shopId) {
    return NextResponse.json({
      price: CERTIFICATION_PRICE_GNF,
      currency: CERTIFICATION_CURRENCY,
      durationMonths: CERTIFICATION_DURATION_MONTHS,
      privileges: CERTIFIED_PRIVILEGES,
    });
  }

  try {
    const shop = await requireOwnedShop(user.userId, shopId);
    return NextResponse.json({
      price: CERTIFICATION_PRICE_GNF,
      currency: CERTIFICATION_CURRENCY,
      durationMonths: CERTIFICATION_DURATION_MONTHS,
      privileges: CERTIFIED_PRIVILEGES,
      shop: {
        id: shop.id,
        name: shop.name,
        isCertified: isShopCurrentlyCertified(shop),
        certifiedAt: shop.certifiedAt,
        certificationExpiresAt: shop.certificationExpiresAt,
      },
    });
  } catch {
    return NextResponse.json({ error: "Boutique introuvable" }, { status: 404 });
  }
}

export async function POST(request: Request) {
  const user = await getCurrentUserFromCookie();
  if (!user) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });

  try {
    await requirePermission(user.userId, "shop");
  } catch (error) {
    if (isPermissionDenied(error)) {
      return NextResponse.json({ error: "Permission boutique requise" }, { status: 403 });
    }
    throw error;
  }

  const parsed = postSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "shopId requis" }, { status: 400 });
  }

  const ownerId = await getAccountOwnerId(user.userId);
  let shop;
  try {
    shop = await requireOwnedShop(user.userId, parsed.data.shopId);
  } catch {
    return NextResponse.json({ error: "Boutique introuvable" }, { status: 404 });
  }

  if (isShopCurrentlyCertified(shop)) {
    return NextResponse.json({
      alreadyCertified: true,
      message: "Cette boutique est déjà certifiée.",
      expiresAt: shop.certificationExpiresAt,
    });
  }

  if (!isLengoPayEnabled()) {
    return NextResponse.json(
      {
        error:
          "Paiement LengoPay indisponible. Vérifiez LENGOPAY_API_KEY et LENGOPAY_MERCHANT_ID dans la configuration.",
      },
      { status: 503 }
    );
  }

  const pending = await prisma.shopCertification.findFirst({
    where: { shopId: shop.id, paymentStatus: "pending" },
    orderBy: { createdAt: "desc" },
  });

  const certification =
    pending ??
    (await prisma.shopCertification.create({
      data: {
        shopId: shop.id,
        userId: ownerId,
        amount: CERTIFICATION_PRICE_GNF,
        currency: CERTIFICATION_CURRENCY,
        durationMonths: CERTIFICATION_DURATION_MONTHS,
        paymentStatus: "pending",
        paymentProvider: "lengopay",
      },
    }));

  const appBase = process.env.APP_BASE_URL ?? "http://localhost:3007";
  const lengoRef = `cert-${certification.id}`;

  const checkout = await createLengoPayCheckout({
    orderId: lengoRef,
    amount: CERTIFICATION_PRICE_GNF,
    currency: CERTIFICATION_CURRENCY,
    country: shop.country || "GN",
    merchantId: shop.lengoPayMerchantId ?? undefined,
    returnUrl: `${appBase}/dashboard/shop?certification_paid=1&shopId=${shop.id}&purchaseId=${certification.id}`,
    failureUrl: `${appBase}/dashboard/shop?certification_failed=1&shopId=${shop.id}`,
    callbackUrl:
      process.env.LENGOPAY_WEBHOOK_URL ?? `${appBase}/api/payments/lengopay/webhook`,
  });

  await prisma.shopCertification.update({
    where: { id: certification.id },
    data: {
      amount: CERTIFICATION_PRICE_GNF,
      paymentReference: checkout.paymentReference,
      paymentCheckoutUrl: checkout.checkoutUrl,
    },
  });

  return NextResponse.json({
    checkoutUrl: checkout.checkoutUrl,
    purchaseId: certification.id,
    amount: CERTIFICATION_PRICE_GNF,
    currency: CERTIFICATION_CURRENCY,
    provider: "lengopay",
  });
}
