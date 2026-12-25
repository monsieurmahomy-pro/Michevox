import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePlatformAdmin } from "@/lib/admin-auth";

export async function GET(request: Request) {
  const { user, error } = await requirePlatformAdmin("shops");
  if (!user) return NextResponse.json({ error }, { status: 403 });

  const q = new URL(request.url).searchParams.get("q")?.trim() ?? "";
  const filter = new URL(request.url).searchParams.get("filter");

  const shops = await prisma.shop.findMany({
    where: {
      ...(filter === "suspended" ? { isSuspended: true } : {}),
      ...(filter === "published" ? { isPublished: true, isSuspended: false } : {}),
      ...(filter === "certified" ? { isCertified: true } : {}),
      ...(filter === "draft" ? { isPublished: false, isSuspended: false } : {}),
      ...(q
        ? {
            OR: [
              { name: { contains: q } },
              { slug: { contains: q } },
              { user: { email: { contains: q } } },
            ],
          }
        : {}),
    },
    orderBy: { updatedAt: "desc" },
    take: 100,
    include: {
      user: { select: { id: true, name: true, email: true } },
      _count: { select: { orders: true, products: true, shopCustomers: true } },
      wallet: { select: { availableBalance: true, lockedBalance: true, currency: true } },
    },
  });

  return NextResponse.json({
    shops: shops.map((s) => ({
      id: s.id,
      name: s.name,
      slug: s.slug,
      isPublished: s.isPublished,
      isSuspended: s.isSuspended,
      isCertified: s.isCertified,
      certifiedAt: s.certifiedAt?.toISOString() ?? null,
      certificationExpiresAt: s.certificationExpiresAt?.toISOString() ?? null,
      suspendedAt: s.suspendedAt?.toISOString() ?? null,
      suspendedReason: s.suspendedReason,
      createdAt: s.createdAt.toISOString(),
      owner: s.user,
      orderCount: s._count.orders,
      productCount: s._count.products,
      customerCount: s._count.shopCustomers,
      country: s.country,
      currency: s.currency,
      wallet: s.wallet,
    })),
  });
}
