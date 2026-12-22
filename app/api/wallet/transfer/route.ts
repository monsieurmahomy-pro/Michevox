import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUserFromCookie } from "@/lib/current-user";
import { isPermissionDenied, requirePermission } from "@/lib/account";
import { requireOwnedShop } from "@/lib/shop-access";
import { transferBetweenWallets } from "@/lib/wallet/transfer-service";
import { WalletError } from "@/lib/wallet/wallet-service";

const schema = z.object({
  fromShopId: z.string().min(1),
  toShopId: z.string().min(1),
  amount: z.number().positive(),
  description: z.string().optional(),
});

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
    await requireOwnedShop(user.userId, parsed.data.fromShopId);
    await requireOwnedShop(user.userId, parsed.data.toShopId);

    const fromWallet = await prisma.wallet.findUnique({
      where: { shopId: parsed.data.fromShopId },
    });
    const toWallet = await prisma.wallet.findUnique({
      where: { shopId: parsed.data.toShopId },
    });
    if (!fromWallet || !toWallet) {
      return NextResponse.json({ error: "Wallet introuvable" }, { status: 404 });
    }

    const transfer = await transferBetweenWallets({
      fromWalletId: fromWallet.id,
      toWalletId: toWallet.id,
      amount: parsed.data.amount,
      description: parsed.data.description,
      userId: user.userId,
    });

    return NextResponse.json({ transfer }, { status: 201 });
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
