import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";
import {
  CLEARING_OWNER_ID,
  PLATFORM_OWNER_ID,
  WALLET_OWNER,
  roundMoney,
  type BalanceBucket,
} from "@/lib/wallet/constants";

export class WalletError extends Error {
  constructor(
    message: string,
    public code: string = "WALLET_ERROR"
  ) {
    super(message);
    this.name = "WalletError";
  }
}

type BucketBalances = {
  availableBalance: number;
  pendingBalance: number;
  lockedBalance: number;
};

function bucketField(bucket: BalanceBucket): keyof BucketBalances {
  if (bucket === "available") return "availableBalance";
  if (bucket === "pending") return "pendingBalance";
  return "lockedBalance";
}

async function getWalletForUpdate(
  tx: Prisma.TransactionClient,
  walletId: string
) {
  const wallet = await tx.wallet.findUnique({ where: { id: walletId } });
  if (!wallet || !wallet.isActive) {
    throw new WalletError("Wallet introuvable ou inactif", "NOT_FOUND");
  }
  return wallet;
}

/** Crédite un bucket (montant positif). */
export async function creditBucket(
  tx: Prisma.TransactionClient,
  walletId: string,
  bucket: BalanceBucket,
  amount: number
) {
  const amt = roundMoney(amount);
  if (amt <= 0) throw new WalletError("Montant crédit invalide");

  await getWalletForUpdate(tx, walletId);
  const field = bucketField(bucket);

  await tx.wallet.update({
    where: { id: walletId },
    data: {
      [field]: { increment: amt },
      version: { increment: 1 },
    },
  });
}

/** Débite un bucket — refuse les soldes négatifs. */
export async function debitBucket(
  tx: Prisma.TransactionClient,
  walletId: string,
  bucket: BalanceBucket,
  amount: number
) {
  const amt = roundMoney(amount);
  if (amt <= 0) throw new WalletError("Montant débit invalide");

  const wallet = await getWalletForUpdate(tx, walletId);
  const field = bucketField(bucket);
  const current = wallet[field];

  if (!wallet.isActive) {
    throw new WalletError("Wallet inactif", "INACTIVE");
  }

  if (!wallet.allowNegative && current < amt) {
    throw new WalletError(
      `Solde ${bucket} insuffisant (${current} < ${amt})`,
      "INSUFFICIENT_FUNDS"
    );
  }

  await tx.wallet.update({
    where: { id: walletId },
    data: {
      [field]: { decrement: amt },
      version: { increment: 1 },
    },
  });
}

/** Transfert interne entre buckets du même wallet. */
export async function moveBetweenBuckets(
  tx: Prisma.TransactionClient,
  walletId: string,
  from: BalanceBucket,
  to: BalanceBucket,
  amount: number
) {
  await debitBucket(tx, walletId, from, amount);
  await creditBucket(tx, walletId, to, amount);
}

export async function getOrCreateShopWallet(
  tx: Prisma.TransactionClient,
  shopId: string,
  currency = "XOF"
) {
  const existing = await tx.wallet.findUnique({
    where: { shopId },
  });
  if (existing) return existing;

  return tx.wallet.create({
    data: {
      ownerType: WALLET_OWNER.SHOP,
      ownerId: shopId,
      shopId,
      currency,
    },
  });
}

export async function getOrCreateClearingWallet(
  tx: Prisma.TransactionClient,
  currency = "XOF"
) {
  const existing = await tx.wallet.findFirst({
    where: { ownerType: "clearing", ownerId: CLEARING_OWNER_ID },
  });
  if (existing) return existing;

  return tx.wallet.create({
    data: {
      ownerType: "clearing",
      ownerId: CLEARING_OWNER_ID,
      shopId: null,
      currency,
      allowNegative: true,
    },
  });
}

export async function getOrCreatePlatformWallet(
  tx: Prisma.TransactionClient,
  currency = "XOF"
) {
  const existing = await tx.wallet.findFirst({
    where: {
      ownerType: WALLET_OWNER.PLATFORM,
      ownerId: PLATFORM_OWNER_ID,
    },
  });
  if (existing) return existing;

  return tx.wallet.create({
    data: {
      ownerType: WALLET_OWNER.PLATFORM,
      ownerId: PLATFORM_OWNER_ID,
      shopId: null,
      currency,
    },
  });
}

export async function getWalletByShopId(shopId: string) {
  return prisma.wallet.findUnique({ where: { shopId } });
}
