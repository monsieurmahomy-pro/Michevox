export const TX_TYPES = {
  PAYMENT: "PAYMENT",
  ESCROW_HOLD: "ESCROW_HOLD",
  ESCROW_RELEASE: "ESCROW_RELEASE",
  COMMISSION: "COMMISSION",
  WITHDRAWAL: "WITHDRAWAL",
  DEPOSIT: "DEPOSIT",
  REFUND: "REFUND",
  TRANSFER: "TRANSFER",
  REVERSAL: "REVERSAL",
  DISPUTE: "DISPUTE",
} as const;

export type TxType = (typeof TX_TYPES)[keyof typeof TX_TYPES];

export type BalanceBucket = "available" | "pending" | "locked";

export const ESCROW_STATUS = {
  NONE: "none",
  HELD: "held",
  RELEASED: "released",
  REFUNDED: "refunded",
  DISPUTED: "disputed",
} as const;

export const WITHDRAWAL_STATUS = {
  PENDING: "pending",
  APPROVED: "approved",
  REJECTED: "rejected",
  COMPLETED: "completed",
} as const;

export const WALLET_OWNER = {
  SHOP: "shop",
  PLATFORM: "platform",
} as const;

export const PLATFORM_OWNER_ID = "platform";
export const CLEARING_OWNER_ID = "clearing";

/** Commission plateforme (0.05 = 5 % — modèle économique Michevox V2) */
export function getPlatformCommissionRate(): number {
  const raw = process.env.PLATFORM_COMMISSION_RATE?.trim();
  const n = raw ? parseFloat(raw) : 0.05;
  if (Number.isNaN(n) || n < 0 || n >= 1) return 0.05;
  return n;
}

export const WITHDRAWAL_MIN_AMOUNT = Number(process.env.WALLET_MIN_WITHDRAWAL ?? 5000);
export const WITHDRAWAL_FEE_RATE = Number(process.env.WALLET_WITHDRAWAL_FEE_RATE ?? 0);
export const TRANSFER_DAILY_LIMIT = Number(process.env.WALLET_TRANSFER_DAILY_LIMIT ?? 5_000_000);

export function roundMoney(amount: number): number {
  return Math.round(amount * 100) / 100;
}

export function splitPaymentAmount(total: number): {
  platformFee: number;
  sellerAmount: number;
} {
  const rate = getPlatformCommissionRate();
  const platformFee = roundMoney(total * rate);
  const sellerAmount = roundMoney(total - platformFee);
  return { platformFee, sellerAmount };
}
