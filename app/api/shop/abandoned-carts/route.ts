import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUserFromCookie } from "@/lib/current-user";
import { requireOwnedShop } from "@/lib/shop-access";

export async function GET(request: Request) {
  const user = await getCurrentUserFromCookie();
  if (!user) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });

  const shopId = new URL(request.url).searchParams.get("shopId");
  if (!shopId) return NextResponse.json({ error: "shopId requis" }, { status: 400 });

  try {
    await requireOwnedShop(user.userId, shopId);
  } catch {
    return NextResponse.json({ error: "Boutique introuvable" }, { status: 404 });
  }

  const carts = await prisma.shopAbandonedCart.findMany({
    where: { shopId, recoveredAt: null, subtotal: { gt: 0 } },
    orderBy: { updatedAt: "desc" },
    take: 50,
  });

  return NextResponse.json({
    carts: carts.map((c) => ({
      ...c,
      items: JSON.parse(c.itemsJson) as unknown[],
      createdAt: c.createdAt.toISOString(),
      updatedAt: c.updatedAt.toISOString(),
    })),
  });
}
