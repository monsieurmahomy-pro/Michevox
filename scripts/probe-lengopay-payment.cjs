/**
 * Sonde la création paiement LengoPay et affiche la réponse complète (sans clés).
 */
const fs = require("fs");
const path = require("path");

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

async function main() {
  const env = loadEnv();
  const key = env.LENGOPAY_LICENSE_KEY || env.LENGOPAY_API_KEY;
  const websiteId = env.LENGOPAY_WEBSITE_ID || env.LENGOPAY_MERCHANT_ID;
  let base =
    env.LENGOPAY_API_BASE_URL?.replace(/\/payments\/?$/i, "") ||
    (env.LENGOPAY_USE_SANDBOX === "true"
      ? "https://sandbox.lengopay.com/api/v1"
      : "https://portal.lengopay.com/api/v1");
  const appBase = env.APP_BASE_URL || "http://localhost:3000";

  if (!key || !websiteId) {
    console.log("Missing LENGOPAY key or website id in .env");
    process.exit(1);
  }

  console.log("base:", base);
  console.log("APP_BASE_URL:", appBase);
  console.log("USE_SANDBOX:", env.LENGOPAY_USE_SANDBOX);

  const body = {
    websiteid: websiteId,
    amount: "1000",
    currency: "GNF",
    country: env.LENGOPAY_DEFAULT_COUNTRY || "GN",
    return_url: `${appBase.replace(/\/$/, "")}/shop/test?paid=1`,
    cancel_url: `${appBase.replace(/\/$/, "")}/shop/test?payment=failed`,
    callback_url: `${appBase.replace(/\/$/, "")}/api/payments/lengopay/webhook`,
  };

  const res = await fetch(`${base}/payments`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      Authorization: `Basic ${key}`,
    },
    body: JSON.stringify(body),
  });

  const text = await res.text();
  console.log("HTTP", res.status);
  try {
    const j = JSON.parse(text);
    console.log("response keys:", Object.keys(j));
    console.log(JSON.stringify(j, null, 2));
    if (j.pay_id) {
      const statusRes = await fetch(`${base}/transaction/status`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          Authorization: `Basic ${key}`,
        },
        body: JSON.stringify({ pay_id: j.pay_id, websiteid: websiteId }),
      });
      console.log("status HTTP", statusRes.status, await statusRes.text());
    }
  } catch {
    console.log(text.slice(0, 500));
  }
}

main().catch(console.error);
