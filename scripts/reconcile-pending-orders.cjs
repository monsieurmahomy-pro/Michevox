/**
 * Réconcilie les commandes payées chez LengoPay mais sans escrow (wallet à 0).
 * Usage: node scripts/reconcile-pending-orders.cjs [orderId]
 */
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

function loadEnv() {
  const envPath = path.join(__dirname, "..", ".env");
  const out = {};
  if (!fs.existsSync(envPath)) return out;
  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const t = line.trim();
    if (!t || t.startsWith("#")) continue;
    const i = t.indexOf("=");
    if (i < 1) continue;
    let v = t.slice(i + 1).trim();
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
      v = v.slice(1, -1);
    }
    out[t.slice(0, i)] = v;
  }
  return out;
}

function signPaymentSyncToken(env, orderId) {
  const secret = env.PAYMENT_SYNC_SECRET || env.LENGOPAY_WEBHOOK_SECRET || env.JWT_SECRET;
  if (!secret) {
    throw new Error("PAYMENT_SYNC_SECRET, LENGOPAY_WEBHOOK_SECRET ou JWT_SECRET requis");
  }
  return crypto.createHmac("sha256", secret).update(orderId).digest("hex");
}

async function main() {
  const env = loadEnv();
  const base = (env.APP_BASE_URL || "http://localhost:3000").replace(/\/$/, "");
  const orderId = process.argv[2];

  if (orderId) {
    const token = signPaymentSyncToken(env, orderId);
    const res = await fetch(`${base}/api/payments/lengopay/sync`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId, token }),
    });
    console.log("HTTP", res.status, await res.text());
    return;
  }

  console.log("Indiquez un orderId: node scripts/reconcile-pending-orders.cjs <orderId>");
  console.log("Ou appelez POST /api/payments/lengopay/sync depuis le retour boutique (?paid=1).");
}

main().catch(console.error);
