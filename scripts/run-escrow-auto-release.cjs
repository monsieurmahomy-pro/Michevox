/**
 * Appelle l'API cron de libération escrow (à planifier toutes les heures).
 * Usage: node scripts/run-escrow-auto-release.cjs
 */
const fs = require("fs");
const path = require("path");

function loadEnv() {
  const envPath = path.join(__dirname, "..", ".env");
  if (!fs.existsSync(envPath)) return {};
  const out = {};
  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const t = line.trim();
    if (!t || t.startsWith("#")) continue;
    const i = t.indexOf("=");
    if (i < 1) continue;
    let v = t.slice(i + 1).trim();
    if (
      (v.startsWith('"') && v.endsWith('"')) ||
      (v.startsWith("'") && v.endsWith("'"))
    ) {
      v = v.slice(1, -1);
    }
    out[t.slice(0, i)] = v;
  }
  return out;
}

async function main() {
  const env = loadEnv();
  const base = env.APP_BASE_URL || "http://localhost:3000";
  const secret = env.SCHEDULE_CRON_SECRET;
  if (!secret) {
    console.error("SCHEDULE_CRON_SECRET manquant dans .env");
    process.exit(1);
  }
  const res = await fetch(`${base.replace(/\/$/, "")}/api/cron/escrow-auto-release`, {
    method: "POST",
    headers: { Authorization: `Bearer ${secret}` },
  });
  const text = await res.text();
  console.log(res.status, text);
  process.exit(res.ok ? 0 : 1);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
