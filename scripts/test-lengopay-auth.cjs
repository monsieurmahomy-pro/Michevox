/**
 * Teste les combinaisons auth/URL LengoPay (sans afficher les secrets).
 * Usage: node scripts/test-lengopay-auth.cjs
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
    const k = t.slice(0, i);
    let v = t.slice(i + 1).trim();
    if (
      (v.startsWith('"') && v.endsWith('"')) ||
      (v.startsWith("'") && v.endsWith("'"))
    ) {
      v = v.slice(1, -1);
    }
    out[k] = v;
  }
  return out;
}

function authHeaders(apiKey, secret, mode) {
  const key = apiKey.trim();
  const sec = secret?.trim();
  if (mode === "pair" && sec) {
    return `Basic ${Buffer.from(`${key}:${sec}`, "utf8").toString("base64")}`;
  }
  if (mode === "base64") {
    return `Basic ${Buffer.from(key, "utf8").toString("base64")}`;
  }
  return `Basic ${key}`;
}

async function probe(label, baseUrl, headers, websiteId) {
  const url = `${baseUrl.replace(/\/payments\/?$/, "").replace(/\/$/, "")}/payments`;
  const body = {
    websiteid: websiteId,
    amount: "1000",
    currency: "GNF",
    country: "GN",
    return_url: "http://localhost:3000/",
    cancel_url: "http://localhost:3000/?payment=failed",
    callback_url: "http://localhost:3000/api/payments/lengopay/webhook",
  };
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        Authorization: headers,
      },
      body: JSON.stringify(body),
    });
    let err = "";
    try {
      const j = await res.json();
      err = j.error || j.message || JSON.stringify(j).slice(0, 80);
    } catch {
      err = "";
    }
    console.log(`${label}: HTTP ${res.status} ${err ? `— ${err}` : ""}`);
    return res.status;
  } catch (e) {
    console.log(`${label}: ERREUR réseau — ${e.message}`);
    return 0;
  }
}

async function main() {
  const env = loadEnv();
  const apiKey = env.LENGOPAY_LICENSE_KEY || env.LENGOPAY_API_KEY || "";
  const secret = env.LENGOPAY_SECRET || "";
  const websiteId =
    env.LENGOPAY_WEBSITE_ID || env.LENGOPAY_MERCHANT_ID || "test";
  if (!apiKey) {
    console.log("Aucune clé LENGOPAY_API_KEY / LENGOPAY_LICENSE_KEY");
    process.exit(1);
  }

  const bases = [
    ["portal", "https://portal.lengopay.com/api/v1"],
    ["sandbox", "https://sandbox.lengopay.com/api/v1"],
  ];
  const modes = ["raw", "base64", "pair"];

  for (const [envName, base] of bases) {
    for (const mode of modes) {
      if (mode === "pair" && !secret) continue;
      await probe(
        `${envName} + auth:${mode}`,
        base,
        authHeaders(apiKey, secret, mode),
        websiteId
      );
    }
  }
}

main();
