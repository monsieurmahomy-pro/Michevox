import { prisma } from "@/lib/prisma";
import {
  TX_TYPES,
  WITHDRAWAL_MIN_AMOUNT,
  WITHDRAWAL_STATUS,
  roundMoney,
} from "@/lib/wallet/constants";
import { createLedgerTransaction } from "@/lib/wallet/ledger-service";
import { creditBucket, debitBucket, getWalletByShopId } from "@/lib/wallet/wallet-service";
import { logFinancialAudit } from "@/lib/wallet/audit";
import { notifyPlatformAdmins } from "@/lib/notifications";
import { WalletError } from "@/lib/wallet/wallet-service";

export function calcWithdrawalFee(amount: number): number {
  const rate = Number(process.env.WALLET_WITHDRAWAL_FEE_RATE ?? 0);
  return roundMoney(amount * rate);
}

export async function requestWithdrawal(input: {
  shopId: string;
  amount: number;
  payoutMethod?: string;
  payoutDetails?: Record<string, unknown>;
  userId?: string;
}) {
  const amt = roundMoney(input.amount);
  if (amt < WITHDRAWAL_MIN_AMOUNT) {
    throw new WalletError(
      `Montant minimum de retrait : ${WITHDRAWAL_MIN_AMOUNT}`,
      "MIN_AMOUNT"
    );
  }

  const wallet = await getWalletByShopId(input.shopId);
  if (!wallet) throw new WalletError("Wallet introuvable", "NOT_FOUND");

  const fee = calcWithdrawalFee(amt);
  const netAmount = roundMoney(amt - fee);

  return prisma.$transaction(async (tx) => {
    const withdrawal = await tx.withdrawal.create({
      data: {
        walletId: wallet.id,
        amount: amt,
        fee,
        netAmount,
        currency: wallet.currency,
        status: WITHDRAWAL_STATUS.PENDING,
        payoutMethod: input.payoutMethod ?? null,
        payoutDetails: input.payoutDetails
          ? JSON.stringify(input.payoutDetails)
          : null,
      },
    });

    await debitBucket(tx, wallet.id, "available", amt);
    await creditBucket(tx, wallet.id, "locked", amt);

    await createLedgerTransaction(tx, {
      type: TX_TYPES.WITHDRAWAL,
      amount: amt,
      currency: wallet.currency,
      description: `Demande de retrait ${withdrawal.id}`,
      shopId: input.shopId,
      sourceWalletId: wallet.id,
      idempotencyKey: `withdrawal-${withdrawal.id}`,
      lines: [
        { walletId: wallet.id, entryType: "debit", balanceBucket: "available", amount: amt },
        { walletId: wallet.id, entryType: "credit", balanceBucket: "locked", amount: amt },
      ],
    });

    await logFinancialAudit({
      action: "withdrawal_request",
      entityType: "withdrawal",
      entityId: withdrawal.id,
      userId: input.userId,
      metadata: { amount: amt, fee, netAmount },
    });

    void notifyPlatformAdmins({
      type: "withdrawal",
      title: "Demande de retrait",
      body: `${amt} ${wallet.currency} — validation requise`,
      href: "/kp-admin/withdrawals",
      metadata: { withdrawalId: withdrawal.id, shopId: input.shopId },
    });

    return withdrawal;
  });
}

export async function approveWithdrawal(
  withdrawalId: string,
  reviewerUserId: string
) {
  return prisma.$transaction(async (tx) => {
    const w = await tx.withdrawal.findUnique({ where: { id: withdrawalId } });
    if (!w) throw new Error("Retrait introuvable");
    if (w.status !== WITHDRAWAL_STATUS.PENDING) {
      return { withdrawal: w, duplicate: true };
    }

    const updated = await tx.withdrawal.update({
      where: { id: withdrawalId },
      data: {
        status: WITHDRAWAL_STATUS.APPROVED,
        reviewedBy: reviewerUserId,
        reviewedAt: new Date(),
      },
    });

    await logFinancialAudit({
      action: "withdrawal_approved",
      entityType: "withdrawal",
      entityId: withdrawalId,
      userId: reviewerUserId,
    });

    return { withdrawal: updated, duplicate: false };
  });
}

export async function completeWithdrawal(withdrawalId: string) {
  return prisma.$transaction(async (tx) => {
    const w = await tx.withdrawal.findUnique({ where: { id: withdrawalId } });
    if (!w) throw new Error("Retrait introuvable");
    if (w.status === WITHDRAWAL_STATUS.COMPLETED) {
      return { withdrawal: w, duplicate: true };
    }
    if (w.status !== WITHDRAWAL_STATUS.APPROVED) {
      throw new Error("Retrait non approuvé");
    }

    await debitBucket(tx, w.walletId, "locked", w.amount);

    const updated = await tx.withdrawal.update({
      where: { id: withdrawalId },
      data: {
        status: WITHDRAWAL_STATUS.COMPLETED,
        completedAt: new Date(),
      },
    });

    return { withdrawal: updated, duplicate: false };
  });
}

export async function rejectWithdrawal(
  withdrawalId: string,
  reviewerUserId: string,
  reason: string
) {
  return prisma.$transaction(async (tx) => {
    const w = await tx.withdrawal.findUnique({ where: { id: withdrawalId } });
    if (!w) throw new Error("Retrait introuvable");
    if (w.status !== WITHDRAWAL_STATUS.PENDING) {
      throw new Error("Retrait non annulable");
    }

    const { creditBucket } = await import("@/lib/wallet/wallet-service");
    await creditBucket(tx, w.walletId, "available", w.amount);
    await debitBucket(tx, w.walletId, "locked", w.amount);

    const updated = await tx.withdrawal.update({
      where: { id: withdrawalId },
      data: {
        status: WITHDRAWAL_STATUS.REJECTED,
        reviewedBy: reviewerUserId,
        reviewedAt: new Date(),
        rejectReason: reason,
      },
    });

    return { withdrawal: updated };
  });
}
