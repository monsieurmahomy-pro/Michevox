import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUserFromCookie } from "@/lib/current-user";
import { isPermissionDenied, requirePermission } from "@/lib/account";
import { requireOwnedShop } from "@/lib/shop-access";
import { requestWithdrawal } from "@/lib/wallet/withdrawal-service";
import { WalletError } from "@/lib/wallet/wallet-service";

const schema = z.object({
  shopId: z.string().min(1),
  amount: z.number().positive(),
  payoutMethod: z.string().optional(),
  payoutDetails: z.record(z.unknown()).optional(),
});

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
  if (!shopId) return NextResponse.json({ error: "shopId requis" }, { status: 400 });

  try {
    await requireOwnedShop(user.userId, shopId);
  } catch {
    return NextResponse.json({ error: "Boutique introuvable" }, { status: 404 });
  }

  const wallet = await prisma.wallet.findUnique({ where: { shopId } });
  if (!wallet) return NextResponse.json({ withdrawals: [] });

  const withdrawals = await prisma.withdrawal.findMany({
    where: { walletId: wallet.id },
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  return NextResponse.json({ withdrawals });
}

export async function POST(request: Request) {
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

  const parsed = schema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Données invalides" }, { status: 400 });
  }

  try {
    await requireOwnedShop(user.userId, parsed.data.shopId);
    const withdrawal = await requestWithdrawal({
      shopId: parsed.data.shopId,
      amount: parsed.data.amount,
      payoutMethod: parsed.data.payoutMethod,
      payoutDetails: parsed.data.payoutDetails,
      userId: user.userId,
    });
    return NextResponse.json({ withdrawal }, { status: 201 });
  } catch (err) {
    if (err instanceof WalletError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: 400 });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Erreur" },
      { status: 500 }
    );
  }
}
