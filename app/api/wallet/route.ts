import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUserFromCookie } from "@/lib/current-user";
import { isPermissionDenied, requirePermission } from "@/lib/account";
import { requireOwnedShop } from "@/lib/shop-access";
import { getOrCreateShopWallet } from "@/lib/wallet/wallet-service";

export async function GET(request: Request) {
  const user = await getCurrentUserFromCookie();
  if (!user) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });

  try {
    await requirePermission(user.userId, "wallet");
  } catch (error) {
    if (isPermissionDenied(error)) {
      return NextResponse.json({ error: "Permission wallet requise" }, { status: 403 });
    }
    throw error;
  }

  const shopId = new URL(request.url).searchParams.get("shopId");
  if (!shopId) {
    return NextResponse.json({ error: "shopId requis" }, { status: 400 });
  }

  try {
    await requireOwnedShop(user.userId, shopId);
  } catch {
    return NextResponse.json({ error: "Boutique introuvable" }, { status: 404 });
  }

  let wallet = await prisma.wallet.findUnique({ where: { shopId } });
  if (!wallet) {
    wallet = await prisma.$transaction(async (tx) => getOrCreateShopWallet(tx, shopId));
  }

  const recentTx = await prisma.financialTransaction.findMany({
    where: { shopId },
    orderBy: { createdAt: "desc" },
    take: 50,
    include: { entries: true },
  });

  return NextResponse.json({ wallet, transactions: recentTx });
}
