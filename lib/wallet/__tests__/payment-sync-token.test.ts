import { signPaymentSyncToken, verifyPaymentSyncToken } from "@/lib/payment-sync-token";

process.env.PAYMENT_SYNC_SECRET = "test-payment-sync-secret";

const orderId = "order_test_123";
const token = signPaymentSyncToken(orderId);

if (!verifyPaymentSyncToken(orderId, token)) {
  throw new Error("Token valide refusé");
}

if (verifyPaymentSyncToken(orderId, `${token.slice(0, -1)}0`)) {
  throw new Error("Token modifié accepté");
}

if (verifyPaymentSyncToken("other_order", token)) {
  throw new Error("Token accepté pour une autre commande");
}

console.log("payment-sync-token.test.ts OK");
