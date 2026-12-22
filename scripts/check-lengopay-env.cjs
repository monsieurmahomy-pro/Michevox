const fs = require("fs");
const path = require("path");
const envPath = path.join(__dirname, "..", ".env");
if (!fs.existsSync(envPath)) {
  console.log("no .env");
  process.exit(0);
}
const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
const keys = [
  "LENGOPAY_API_KEY",
  "LENGOPAY_LICENSE_KEY",
  "LENGOPAY_MERCHANT_ID",
  "LENGOPAY_WEBSITE_ID",
  "LENGOPAY_SECRET",
  "LENGOPAY_API_BASE_URL",
  "LENGOPAY_USE_SANDBOX",
  "LENGOPAY_AUTH_MODE",
  "APP_BASE_URL",
];
for (const k of keys) {
  const line = lines.find((l) => l.startsWith(`${k}=`));
  if (!line) {
    console.log(`${k}: ABSENT`);
    continue;
  }
  const v = line.slice(k.length + 1).replace(/^["']|["']$/g, "").trim();
  const extra =
    k.includes("URL") && v.startsWith("http") ? ` (${v.slice(0, 50)})` : "";
  console.log(`${k}: set (len=${v.length})${extra}`);
}
