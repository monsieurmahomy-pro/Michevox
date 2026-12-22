import crypto from "crypto";

function getSyncSecret() {
  const secret =
    process.env.PAYMENT_SYNC_SECRET?.trim() ||
    process.env.LENGOPAY_WEBHOOK_SECRET?.trim() ||
    process.env.JWT_SECRET?.trim();

  if (!secret) {
    throw new Error("PAYMENT_SYNC_SECRET ou secret applicatif manquant");
  }

  return secret;
}

export function signPaymentSyncToken(orderId: string) {
  return crypto.createHmac("sha256", getSyncSecret()).update(orderId).digest("hex");
}

export function verifyPaymentSyncToken(orderId: string, token: string) {
  const expected = signPaymentSyncToken(orderId);
  try {
    return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(token));
  } catch {
    return false;
  }
}
