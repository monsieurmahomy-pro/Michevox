import { prisma } from "@/lib/prisma";
import { TX_TYPES, TRANSFER_DAILY_LIMIT, roundMoney } from "@/lib/wallet/constants";
import { createLedgerTransaction } from "@/lib/wallet/ledger-service";
import { creditBucket, debitBucket, WalletError } from "@/lib/wallet/wallet-service";
import { logFinancialAudit } from "@/lib/wallet/audit";

export async function transferBetweenWallets(input: {
  fromWalletId: string;
  toWalletId: string;
  amount: number;
  description?: string;
  userId?: string;
}) {
  const amt = roundMoney(input.amount);
  if (amt <= 0) throw new WalletError("Montant invalide");
  if (input.fromWalletId === input.toWalletId) {
    throw new WalletError("Transfert vers le même wallet impossible");
  }

  const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const daily = await prisma.transfer.aggregate({
    where: {
      fromWalletId: input.fromWalletId,
      createdAt: { gte: since },
      status: "completed",
    },
    _sum: { amount: true },
  });
  const dailyTotal = (daily._sum.amount ?? 0) + amt;
  if (dailyTotal > TRANSFER_DAILY_LIMIT) {
    throw new WalletError("Limite de transfert journalière dépassée", "LIMIT_EXCEEDED");
  }

  return prisma.$transaction(async (tx) => {
    const from = await tx.wallet.findUnique({ where: { id: input.fromWalletId } });
    const to = await tx.wallet.findUnique({ where: { id: input.toWalletId } });
    if (!from || !to) throw new WalletError("Wallet introuvable");
    if (from.currency !== to.currency) {
      throw new WalletError("Devises incompatibles");
    }

    await debitBucket(tx, from.id, "available", amt);
    await creditBucket(tx, to.id, "available", amt);

    const transfer = await tx.transfer.create({
      data: {
        fromWalletId: from.id,
        toWalletId: to.id,
        amount: amt,
        currency: from.currency,
        status: "completed",
        description: input.description ?? null,
      },
    });

    await createLedgerTransaction(tx, {
      type: TX_TYPES.TRANSFER,
      amount: amt,
      currency: from.currency,
      description: input.description ?? `Transfert ${transfer.id}`,
      sourceWalletId: from.id,
      destWalletId: to.id,
      idempotencyKey: `transfer-${transfer.id}`,
      lines: [
        { walletId: from.id, entryType: "debit", balanceBucket: "available", amount: amt },
        { walletId: to.id, entryType: "credit", balanceBucket: "available", amount: amt },
      ],
    });

    await logFinancialAudit({
      action: "transfer",
      entityType: "transfer",
      entityId: transfer.id,
      userId: input.userId,
      metadata: { amount: amt, from: from.id, to: to.id },
    });

    return transfer;
  });
}
