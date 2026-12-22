import {
  splitPaymentAmount,
  roundMoney,
  getPlatformCommissionRate,
  WITHDRAWAL_MIN_AMOUNT,
} from "@/lib/wallet/constants";
import { calcWithdrawalFee } from "@/lib/wallet/withdrawal-service";

function assertSplit(
  total: number,
  expectedFee: number,
  expectedSeller: number,
  label: string
) {
  const { platformFee, sellerAmount } = splitPaymentAmount(total);
  if (roundMoney(platformFee + sellerAmount) !== total) {
    throw new Error(
      `${label}: split invalide ${platformFee} + ${sellerAmount} !== ${total}`
    );
  }
  if (platformFee !== expectedFee || sellerAmount !== expectedSeller) {
    throw new Error(
      `${label}: attendu ${expectedFee}/${expectedSeller}, reçu ${platformFee}/${sellerAmount}`
    );
  }
}

// Commission par défaut Michevox V2 (5 %)
delete process.env.PLATFORM_COMMISSION_RATE;
const defaultRate = getPlatformCommissionRate();
if (defaultRate !== 0.05) {
  throw new Error(`Taux par défaut attendu 0.05, reçu ${defaultRate}`);
}
assertSplit(200_000, 10_000, 190_000, "commission 5 %");

// Taux personnalisable via env
process.env.PLATFORM_COMMISSION_RATE = "0.1";
assertSplit(200_000, 20_000, 180_000, "commission 10 % (env)");

delete process.env.PLATFORM_COMMISSION_RATE;
assertSplit(50_000, 2_500, 47_500, "vente 50 000 — net vendeur");
assertSplit(1_000, 50, 950, "micro-vente 1 000");

if (WITHDRAWAL_MIN_AMOUNT !== 5_000) {
  throw new Error(`Minimum retrait attendu 5000, reçu ${WITHDRAWAL_MIN_AMOUNT}`);
}

delete process.env.WALLET_WITHDRAWAL_FEE_RATE;
if (calcWithdrawalFee(20_000) !== 0) {
  throw new Error("Frais de retrait par défaut doivent être 0");
}
process.env.WALLET_WITHDRAWAL_FEE_RATE = "0.02";
if (calcWithdrawalFee(20_000) !== 400) {
  throw new Error(`Frais 2 % attendu 400, reçu ${calcWithdrawalFee(20_000)}`);
}

console.log("escrow-math.test.ts OK");
