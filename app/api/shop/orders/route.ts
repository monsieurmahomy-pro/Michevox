import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUserFromCookie } from "@/lib/current-user";
import { isPermissionDenied, requirePermission } from "@/lib/account";
import { requireOwnedShop } from "@/lib/shop-access";

export async function GET(request: Request) {
  const currentUser = await getCurrentUserFromCookie();
  if (!currentUser) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  try {
    await requirePermission(currentUser.userId, "shop");
  } catch (error) {
    if (isPermissionDenied(error)) {
      return NextResponse.json({ error: "Permission boutique requise" }, { status: 403 });
    }
    throw error;
  }

  const shopId = new URL(request.url).searchParams.get("shopId");
  if (!shopId) {
    return NextResponse.json({ error: "Paramètre shopId requis" }, { status: 400 });
  }

  try {
    await requireOwnedShop(currentUser.userId, shopId);
  } catch {
    return NextResponse.json({ error: "Boutique introuvable" }, { status: 404 });
  }

  const orders = await prisma.shopOrder.findMany({
    where: { shopId },
    include: { items: true },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({
    orders: orders.map((o) => ({
      ...o,
      createdAt: o.createdAt.toISOString(),
    })),
  });
}
