import { NextResponse } from "next/server";
import { getCurrentUserFromCookie } from "@/lib/current-user";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  const user = await getCurrentUserFromCookie();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Admin requis" }, { status: 403 });
  }

  const status = new URL(request.url).searchParams.get("status") ?? undefined;

  const withdrawals = await prisma.withdrawal.findMany({
    where: status ? { status } : undefined,
    orderBy: { createdAt: "desc" },
    take: 100,
    include: {
      wallet: {
        select: {
          id: true,
          ownerType: true,
          ownerId: true,
          currency: true,
        },
      },
    },
  });

  const shopIds = Array.from(
    new Set(
      withdrawals
        .filter((w) => w.wallet.ownerType === "shop")
        .map((w) => w.wallet.ownerId)
    )
  );

  const shops =
    shopIds.length > 0
      ? await prisma.shop.findMany({
          where: { id: { in: shopIds } },
          select: { id: true, name: true, slug: true },
        })
      : [];

  const shopMap = new Map(shops.map((s) => [s.id, s]));

  return NextResponse.json({
    withdrawals: withdrawals.map((w) => ({
      id: w.id,
      amount: w.amount,
      fee: w.fee,
      netAmount: w.netAmount,
      currency: w.currency,
      status: w.status,
      payoutMethod: w.payoutMethod,
      createdAt: w.createdAt.toISOString(),
      reviewedAt: w.reviewedAt?.toISOString() ?? null,
      rejectReason: w.rejectReason,
      shop: shopMap.get(w.wallet.ownerId) ?? null,
    })),
  });
}
