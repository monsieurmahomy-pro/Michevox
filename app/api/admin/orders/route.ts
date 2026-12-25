import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePlatformAdmin } from "@/lib/admin-auth";
import { formatDeliveryZoneLabel, formatConfirmWindow } from "@/lib/delivery-policy";
import type { DeliveryZone } from "@/lib/delivery-policy";

export async function GET(request: Request) {
  const { user, error } = await requirePlatformAdmin("orders");
  if (!user) return NextResponse.json({ error }, { status: 403 });

  const escrowStatus = new URL(request.url).searchParams.get("escrowStatus");
  const status = new URL(request.url).searchParams.get("status");

  const orders = await prisma.shopOrder.findMany({
    where: {
      paymentStatus: "paid",
      ...(escrowStatus ? { escrowStatus } : {}),
      ...(status ? { status } : {}),
    },
    orderBy: { createdAt: "desc" },
    take: 100,
    include: {
      shop: { select: { id: true, name: true, slug: true, isSuspended: true } },
      items: { select: { titleSnapshot: true, quantity: true, lineTotal: true } },
    },
  });

  return NextResponse.json({
    orders: orders.map((o) => {
      const zone = (o.deliveryZone === "conakry" || o.deliveryZone === "interior"
        ? o.deliveryZone
        : "interior") as DeliveryZone;
      return {
        id: o.id,
        customerName: o.customerName,
        customerPhone: o.customerPhone,
        totalAmount: o.totalAmount,
        sellerNetAmount: o.sellerNetAmount,
        currency: o.currency,
        status: o.status,
        escrowStatus: o.escrowStatus,
        deliveryCity: o.deliveryCity,
        deliveryZoneLabel: formatDeliveryZoneLabel(zone),
        confirmWindow: formatConfirmWindow(zone),
        deliveryConfirmedAt: o.deliveryConfirmedAt?.toISOString() ?? null,
        deliveryConfirmedBy: o.deliveryConfirmedBy,
        escrowAutoReleaseAt: o.escrowAutoReleaseAt?.toISOString() ?? null,
        paidAt: o.paidAt?.toISOString() ?? null,
        createdAt: o.createdAt.toISOString(),
        shop: o.shop,
        items: o.items,
      };
    }),
  });
}
