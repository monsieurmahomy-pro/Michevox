import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";
import type { BalanceBucket, TxType } from "@/lib/wallet/constants";
import { roundMoney } from "@/lib/wallet/constants";

export type LedgerLineInput = {
  walletId: string;
  entryType: "debit" | "credit";
  balanceBucket: BalanceBucket;
  amount: number;
};

export type CreateTransactionInput = {
  type: TxType;
  amount: number;
  currency: string;
  description?: string;
  metadata?: Record<string, unknown>;
  orderId?: string;
  shopId?: string;
  sourceWalletId?: string;
  destWalletId?: string;
  idempotencyKey?: string;
  reference?: string;
  lines: LedgerLineInput[];
};

function sumDebitsCredits(lines: LedgerLineInput[]) {
  let debits = 0;
  let credits = 0;
  for (const line of lines) {
    const amt = roundMoney(line.amount);
    if (line.entryType === "debit") debits += amt;
    else credits += amt;
  }
  return { debits: roundMoney(debits), credits: roundMoney(credits) };
}

/**
 * Crée une transaction financière immutable + écritures ledger (double entrée).
 * À appeler uniquement depuis une transaction Prisma parente.
 */
export async function createLedgerTransaction(
  tx: Prisma.TransactionClient,
  input: CreateTransactionInput
) {
  const { debits, credits } = sumDebitsCredits(input.lines);
  if (debits !== credits) {
    throw new Error(
      `Écriture déséquilibrée: débits=${debits} crédits=${credits} (type=${input.type})`
    );
  }

  const reference =
    input.reference ??
    `TX-${input.type}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;

  if (input.idempotencyKey) {
    const existing = await tx.financialTransaction.findUnique({
      where: { idempotencyKey: input.idempotencyKey },
      include: { entries: true },
    });
    if (existing) return existing;
  }

  const transaction = await tx.financialTransaction.create({
    data: {
      reference,
      idempotencyKey: input.idempotencyKey ?? null,
      type: input.type,
      status: "completed",
      amount: roundMoney(input.amount),
      currency: input.currency,
      description: input.description ?? null,
      metadata: input.metadata ? JSON.stringify(input.metadata) : null,
      orderId: input.orderId ?? null,
      shopId: input.shopId ?? null,
      sourceWalletId: input.sourceWalletId ?? null,
      destWalletId: input.destWalletId ?? null,
      entries: {
        create: input.lines.map((line) => ({
          walletId: line.walletId,
          entryType: line.entryType,
          balanceBucket: line.balanceBucket,
          amount: roundMoney(line.amount),
        })),
      },
    },
    include: { entries: true },
  });

  return transaction;
}
