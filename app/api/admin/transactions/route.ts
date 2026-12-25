import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePlatformAdmin } from "@/lib/admin-auth";

export async function GET(request: Request) {
  const { user, error } = await requirePlatformAdmin("transactions");
  if (!user) return NextResponse.json({ error }, { status: 403 });

  const type = new URL(request.url).searchParams.get("type");

  const transactions = await prisma.financialTransaction.findMany({
    where: type ? { type } : undefined,
    orderBy: { createdAt: "desc" },
    take: 100,
    include: {
      entries: {
        include: {
          wallet: {
            select: {
              ownerType: true,
              shopId: true,
              shop: { select: { name: true, slug: true } },
            },
          },
        },
      },
    },
  });

  return NextResponse.json({
    transactions: transactions.map((t) => ({
      id: t.id,
      reference: t.reference,
      type: t.type,
      amount: t.amount,
      currency: t.currency,
      description: t.description,
      orderId: t.orderId,
      shopId: t.shopId,
      createdAt: t.createdAt.toISOString(),
      entries: t.entries.map((e) => ({
        entryType: e.entryType,
        balanceBucket: e.balanceBucket,
        amount: e.amount,
        shopName: e.wallet.shop?.name ?? e.wallet.ownerType,
      })),
    })),
  });
}
