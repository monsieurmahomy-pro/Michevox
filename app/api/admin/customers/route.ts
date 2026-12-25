import { NextResponse } from "next/server";
import { requirePlatformAdmin } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  const { user, error } = await requirePlatformAdmin("customers");
  if (!user) return NextResponse.json({ error }, { status: 403 });

  const shopId = new URL(request.url).searchParams.get("shopId") ?? undefined;
  const q = new URL(request.url).searchParams.get("q")?.trim() ?? "";

  const customers = await prisma.shopCustomer.findMany({
    where: {
      ...(shopId ? { shopId } : {}),
      ...(q
        ? {
            OR: [
              { user: { name: { contains: q } } },
              { user: { email: { contains: q } } },
              { user: { phone: { contains: q } } },
              { contact: { phone: { contains: q } } },
            ],
          }
        : {}),
    },
    orderBy: { registeredAt: "desc" },
    take: 100,
    include: {
      user: { select: { id: true, name: true, email: true, phone: true, createdAt: true } },
      shop: { select: { id: true, name: true, slug: true } },
      contact: { select: { id: true, stage: true, source: true, city: true } },
    },
  });

  const withOrderCount = await Promise.all(
    customers.map(async (c) => {
      const orderCount = await prisma.shopOrder.count({
        where: { shopId: c.shopId, customerUserId: c.userId },
      });
      return {
        id: c.id,
        registeredAt: c.registeredAt.toISOString(),
        user: c.user,
        shop: c.shop,
        contact: c.contact,
        orderCount,
      };
    })
  );

  const shops = await prisma.shop.findMany({
    select: { id: true, name: true, slug: true },
    orderBy: { name: "asc" },
  });

  return NextResponse.json({ customers: withOrderCount, shops });
}
