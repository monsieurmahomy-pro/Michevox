const fs = require("fs");
const path = require("path");
const { spawnSync } = require("child_process");

function parseEnv(filePath) {
  const out = {};
  if (!fs.existsSync(filePath)) return out;
  for (const line of fs.readFileSync(filePath, "utf8").split(/\r?\n/)) {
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

const SKIP = new Set([
  "DATABASE_URL",
  "DATABASE_URL_UNPOOLED",
  "DIRECT_URL",
  "POSTGRES_URL",
  "POSTGRES_PRISMA_URL",
  "POSTGRES_URL_NON_POOLING",
  "POSTGRES_URL_NO_SSL",
  "POSTGRES_USER",
  "POSTGRES_HOST",
  "POSTGRES_PASSWORD",
  "POSTGRES_DATABASE",
  "PGHOST",
  "PGHOST_UNPOOLED",
  "PGUSER",
  "PGPASSWORD",
  "PGDATABASE",
  "AWS_ACCESS_KEY_ID",
  "AWS_SECRET_ACCESS_KEY",
  "AWS_REGION",
  "AWS_ENDPOINT_URL_S3",
  "NEON_PROJECT_ID",
  "NEON_AI_GATEWAY_BASE_URL",
  "NEON_AI_GATEWAY_TOKEN",
  "NEON_DATA_API_URL",
  "VERCEL_OIDC_TOKEN",
  "LENGOPAY_PUBLIC_BASE_URL",
  "LENGOPAY_ALLOW_LOCAL_URLS",
]);

const root = path.join(__dirname, "..");
const env = parseEnv(path.join(root, ".env"));
env.APP_BASE_URL = "https://michevox.com";
env.SHOP_ROOT_DOMAIN = "michevox.com";
env.LENGOPAY_WEBHOOK_URL = "https://michevox.com/api/payments/lengopay/webhook";
env.LENGOPAY_USE_SANDBOX = env.LENGOPAY_USE_SANDBOX || "false";
env.LENGOPAY_DEFAULT_COUNTRY = env.LENGOPAY_DEFAULT_COUNTRY || "GN";

const vercel = path.join(root, "node_modules", "vercel", "dist", "vc.js");
let added = 0;
let skipped = 0;

for (const [key, value] of Object.entries(env)) {
  if (SKIP.has(key) || !value || value.startsWith("file:")) {
    skipped += 1;
    continue;
  }
  const r = spawnSync(
    process.execPath,
    [
      vercel,
      "env",
      "add",
      key,
      "--environment",
      "production,preview,development",
      "--value",
      value,
      "--force",
      "--yes",
      "--sensitive",
    ],
    { cwd: root, encoding: "utf8" }
  );
  if (r.status === 0) {
    added += 1;
    console.log("SET " + key);
  } else {
    console.log("FAIL " + key + " " + (r.stderr || r.stdout || "").split("\n")[0]);
  }
}

console.log("ENV_DONE added=" + added + " skipped=" + skipped);
