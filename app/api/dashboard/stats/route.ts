import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUserFromCookie } from "@/lib/current-user";

export async function GET() {
  const currentUser = await getCurrentUserFromCookie();
  if (!currentUser) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  const userId = currentUser.userId;

  const [
    totalContacts,
    totalScheduled,
    totalSent,
    totalFailed,
    shops,
    recentContacts,
  ] = await Promise.all([
    prisma.contact.count({ where: { userId } }),
    prisma.scheduledMessage.count({ where: { userId, status: "scheduled" } }),
    prisma.scheduledMessage.count({ where: { userId, status: "sent" } }),
    prisma.scheduledMessage.count({ where: { userId, status: "failed" } }),
    prisma.shop.findMany({
      where: { userId },
      select: {
        id: true,
        name: true,
        slug: true,
        isPublished: true,
        _count: { select: { products: true, orders: true } },
      },
    }),
    prisma.contact.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: 5,
      select: { id: true, name: true, phone: true, stage: true, createdAt: true },
    }),
  ]);

  const totalOrders = shops.reduce((sum, s) => sum + s._count.orders, 0);
  const totalProducts = shops.reduce((sum, s) => sum + s._count.products, 0);

  const orderStats = await prisma.shopOrder.aggregate({
    where: { shop: { userId } },
    _sum: { totalAmount: true },
    _count: true,
  });

  const paidOrders = await prisma.shopOrder.aggregate({
    where: { shop: { userId }, paymentStatus: "paid" },
    _sum: { totalAmount: true },
    _count: true,
  });

  // Contact stages distribution
  const stageGroups = await prisma.contact.groupBy({
    by: ["stage"],
    where: { userId },
    _count: true,
  });

  const pipeline = stageGroups.reduce(
    (acc, g) => ({ ...acc, [g.stage]: g._count }),
    {} as Record<string, number>
  );

  // Orders over last 7 days
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

  const recentOrders = await prisma.shopOrder.findMany({
    where: { shop: { userId }, createdAt: { gte: sevenDaysAgo } },
    select: { totalAmount: true, createdAt: true, paymentStatus: true },
    orderBy: { createdAt: "asc" },
  });

  return NextResponse.json({
    contacts: totalContacts,
    scheduledMessages: totalScheduled,
    sentMessages: totalSent,
    failedMessages: totalFailed,
    shops: shops.length,
    totalOrders,
    totalProducts,
    revenue: paidOrders._sum.totalAmount ?? 0,
    totalOrderAmount: orderStats._sum.totalAmount ?? 0,
    paidOrderCount: paidOrders._count,
    pipeline,
    recentContacts,
    recentOrders,
    shopList: shops,
  });
}
