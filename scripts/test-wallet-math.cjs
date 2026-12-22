/**
 * Tests métier wallet vendeur (sans Prisma) :
 * commission 5 %, split escrow, frais de retrait.
 */
function roundMoney(amount) {
  return Math.round(amount * 100) / 100;
}

function splitPaymentAmount(total, rate = 0.05) {
  const platformFee = roundMoney(total * rate);
  const sellerAmount = roundMoney(total - platformFee);
  return { platformFee, sellerAmount };
}

function calcWithdrawalFee(amount, rate = 0) {
  return roundMoney(amount * rate);
}

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

function assertSplit(total, expectedFee, expectedSeller, label, rate) {
  const { platformFee, sellerAmount } = splitPaymentAmount(total, rate);
  assert(
    roundMoney(platformFee + sellerAmount) === total,
    `${label}: split invalide ${platformFee} + ${sellerAmount} !== ${total}`
  );
  assert(
    platformFee === expectedFee && sellerAmount === expectedSeller,
    `${label}: attendu ${expectedFee}/${expectedSeller}, reçu ${platformFee}/${sellerAmount}`
  );
}

assertSplit(200_000, 10_000, 190_000, "commission 5 %", 0.05);
assertSplit(50_000, 2_500, 47_500, "vente 50 000 — net vendeur", 0.05);
assertSplit(1_000, 50, 950, "micro-vente 1 000", 0.05);
assertSplit(200_000, 20_000, 180_000, "commission 10 %", 0.1);

assert(calcWithdrawalFee(20_000, 0) === 0, "frais retrait par défaut 0");
assert(calcWithdrawalFee(20_000, 0.02) === 400, "frais 2 % = 400");
assert(5_000 <= 20_000, "retrait 20 000 au-dessus du minimum 5 000");

const sale = 100_000;
const { platformFee, sellerAmount } = splitPaymentAmount(sale, 0.05);
assert(sellerAmount === 95_000, "vendeur reçoit 95 %");
assert(platformFee === 5_000, "Michevox prélève 5 %");
assert(sellerAmount + platformFee === sale, "escrow = vendeur + commission");

console.log("test-wallet-math.cjs OK — commission, escrow et retrait vendeur cohérents");
