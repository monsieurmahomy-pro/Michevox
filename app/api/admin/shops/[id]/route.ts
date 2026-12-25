import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requirePlatformAdmin } from "@/lib/admin-auth";
import { notifyShopOwner } from "@/lib/notifications";
import { activateShopCertification, revokeShopCertification } from "@/lib/shop/certification";

const schema = z.object({
  action: z.enum(["suspend", "unsuspend", "publish", "unpublish", "certify", "revoke_certification"]),
  reason: z.string().optional(),
});

export async function GET(
  _request: Request,
  { params }: { params: { id: string } }
) {
  const { user, error } = await requirePlatformAdmin("shops");
  if (!user) return NextResponse.json({ error }, { status: 403 });

  const shop = await prisma.shop.findUnique({
    where: { id: params.id },
    include: {
      user: { select: { id: true, name: true, email: true, phone: true, isActive: true } },
      wallet: { select: { availableBalance: true, lockedBalance: true, currency: true } },
      _count: {
        select: { orders: true, products: true, shopCustomers: true },
      },
    },
  });
  if (!shop) return NextResponse.json({ error: "Boutique introuvable" }, { status: 404 });

  const [recentOrders, products, gmv] = await Promise.all([
    prisma.shopOrder.findMany({
      where: { shopId: shop.id },
      orderBy: { createdAt: "desc" },
      take: 15,
      select: {
        id: true,
        customerName: true,
        totalAmount: true,
        currency: true,
        status: true,
        paymentStatus: true,
        escrowStatus: true,
        createdAt: true,
      },
    }),
    prisma.shopProduct.findMany({
      where: { shopId: shop.id },
      orderBy: { createdAt: "desc" },
      take: 12,
      select: {
        id: true,
        title: true,
        price: true,
        status: true,
        isPublished: true,
        stock: true,
      },
    }),
    prisma.shopOrder.aggregate({
      where: { shopId: shop.id, paymentStatus: "paid" },
      _sum: { totalAmount: true },
      _count: true,
    }),
  ]);

  return NextResponse.json({
    shop: {
      id: shop.id,
      name: shop.name,
      slug: shop.slug,
      description: shop.description,
      isPublished: shop.isPublished,
      isSuspended: shop.isSuspended,
      isCertified: shop.isCertified,
      certifiedAt: shop.certifiedAt?.toISOString() ?? null,
      certificationExpiresAt: shop.certificationExpiresAt?.toISOString() ?? null,
      suspendedAt: shop.suspendedAt?.toISOString() ?? null,
      suspendedReason: shop.suspendedReason,
      createdAt: shop.createdAt.toISOString(),
      updatedAt: shop.updatedAt.toISOString(),
      country: shop.country,
      currency: shop.currency,
      owner: shop.user,
      wallet: shop.wallet,
      orderCount: shop._count.orders,
      productCount: shop._count.products,
      customerCount: shop._count.shopCustomers,
      paidOrderCount: gmv._count,
      gmvPaid: gmv._sum.totalAmount ?? 0,
    },
    recentOrders: recentOrders.map((o) => ({
      ...o,
      createdAt: o.createdAt.toISOString(),
    })),
    products,
  });
}

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } }
) {
  const { user, error } = await requirePlatformAdmin("shops");
  if (!user) return NextResponse.json({ error }, { status: 403 });

  const parsed = schema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Action invalide" }, { status: 400 });
  }

  const shop = await prisma.shop.findUnique({ where: { id: params.id } });
  if (!shop) {
    return NextResponse.json({ error: "Boutique introuvable" }, { status: 404 });
  }

  const now = new Date();
  let data: Record<string, unknown> = {};

  switch (parsed.data.action) {
    case "suspend":
      data = {
        isSuspended: true,
        isPublished: false,
        suspendedAt: now,
        suspendedReason: parsed.data.reason?.trim() || "Non-respect des règles Michevox",
        suspendedByUserId: user.userId,
      };
      break;
    case "unsuspend":
      data = {
        isSuspended: false,
        suspendedAt: null,
        suspendedReason: null,
        suspendedByUserId: null,
      };
      break;
    case "publish":
      if (shop.isSuspended) {
        return NextResponse.json(
          { error: "Réactivez d'abord la boutique (levée de suspension)" },
          { status: 400 }
        );
      }
      data = { isPublished: true };
      break;
    case "unpublish":
      data = { isPublished: false };
      break;
    case "certify":
    case "revoke_certification": {
      if (parsed.data.action === "certify") {
        await activateShopCertification(shop.id);
        await notifyShopOwner(shop.id, {
          type: "shop",
          title: "Boutique certifiée",
          body: "Votre boutique est maintenant certifiée. Vos produits sont mis en avant sur le Marketplace.",
          href: "/dashboard/shop",
        });
      } else {
        await revokeShopCertification(shop.id);
      }
      const certifiedShop = await prisma.shop.findUnique({
        where: { id: params.id },
        include: { user: { select: { name: true, email: true } } },
      });
      return NextResponse.json({ shop: certifiedShop });
    }
  }

  const updated = await prisma.shop.update({
    where: { id: params.id },
    data,
    include: { user: { select: { name: true, email: true } } },
  });

  if (parsed.data.action === "suspend") {
    await notifyShopOwner(shop.id, {
      type: "shop",
      title: "Boutique suspendue",
      body: updated.suspendedReason ?? undefined,
      href: "/dashboard/shop",
    });
  } else if (parsed.data.action === "unsuspend") {
    await notifyShopOwner(shop.id, {
      type: "shop",
      title: "Suspension levée",
      body: "Votre boutique peut être republiée depuis le dashboard.",
      href: "/dashboard/shop",
    });
  }

  return NextResponse.json({ shop: updated });
}
