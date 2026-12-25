import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePlatformAdmin } from "@/lib/admin-auth";
import { ESCROW_STATUS } from "@/lib/wallet/constants";

export async function GET() {
  const { user, error } = await requirePlatformAdmin("overview");
  if (!user) return NextResponse.json({ error }, { status: 403 });

  const [
    heldEscrowCount,
    pendingWithdrawals,
    suspendedShops,
    deliveryConfirmedHeld,
    totalShops,
    publishedShops,
    totalCustomers,
    paidOrdersToday,
  ] = await Promise.all([
    prisma.shopOrder.count({
      where: { escrowStatus: ESCROW_STATUS.HELD, paymentStatus: "paid" },
    }),
    prisma.withdrawal.count({ where: { status: "pending" } }),
    prisma.shop.count({ where: { isSuspended: true } }),
    prisma.shopOrder.count({
      where: {
        escrowStatus: ESCROW_STATUS.HELD,
        deliveryConfirmedBy: "customer",
      },
    }),
    prisma.shop.count(),
    prisma.shop.count({ where: { isPublished: true, isSuspended: false } }),
    prisma.shopCustomer.count(),
    prisma.shopOrder.count({
      where: {
        paymentStatus: "paid",
        paidAt: { gte: new Date(new Date().setHours(0, 0, 0, 0)) },
      },
    }),
  ]);

  return NextResponse.json({
    stats: {
      heldEscrowCount,
      pendingWithdrawals,
      suspendedShops,
      deliveryConfirmedHeld,
      totalShops,
      publishedShops,
      totalCustomers,
      paidOrdersToday,
    },
  });
}
