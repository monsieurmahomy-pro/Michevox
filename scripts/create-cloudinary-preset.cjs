#!/usr/bin/env node

const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "..");
const envPath = path.join(root, ".env");

function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return;

  const lines = fs.readFileSync(filePath, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#") || !trimmed.includes("=")) continue;

    const [key, ...rest] = trimmed.split("=");
    if (!key || process.env[key]) continue;

    const rawValue = rest.join("=").trim();
    process.env[key] = rawValue.replace(/^["']|["']$/g, "");
  }
}

function requiredEnv(name) {
  const value = process.env[name]?.trim();
  if (!value || value.includes("your-")) {
    throw new Error(`${name} est manquant ou non configuré.`);
  }
  return value;
}

function getCloudinaryCredentials() {
  const cloudinaryUrl = process.env.CLOUDINARY_URL?.trim();
  if (cloudinaryUrl) {
    try {
      const url = new URL(cloudinaryUrl);
      if (url.protocol === "cloudinary:" && url.username && url.password && url.hostname) {
        return {
          cloudName: url.hostname,
          apiKey: decodeURIComponent(url.username),
          apiSecret: decodeURIComponent(url.password),
        };
      }
    } catch {
      throw new Error("CLOUDINARY_URL est invalide.");
    }
  }

  return {
    cloudName: requiredEnv("CLOUDINARY_CLOUD_NAME"),
    apiKey: requiredEnv("CLOUDINARY_API_KEY"),
    apiSecret: requiredEnv("CLOUDINARY_API_SECRET"),
  };
}

async function cloudinaryRequest({ method, pathname, body }) {
  const { cloudName, apiKey, apiSecret } = getCloudinaryCredentials();
  const auth = Buffer.from(`${apiKey}:${apiSecret}`).toString("base64");
  const url = `https://api.cloudinary.com/v1_1/${cloudName}${pathname}`;

  const response = await fetch(url, {
    method,
    headers: {
      Authorization: `Basic ${auth}`,
      ...(body ? { "Content-Type": "application/json" } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  const text = await response.text();
  const data = text ? JSON.parse(text) : {};

  if (!response.ok) {
    const message = data?.error?.message ?? `${response.status} ${response.statusText}`;
    const error = new Error(message);
    error.status = response.status;
    throw error;
  }

  return data;
}

async function ensureUploadPreset() {
  loadEnvFile(envPath);

  const presetName = requiredEnv("CLOUDINARY_UPLOAD_PRESET");
  const config = {
    name: presetName,
    unsigned: true,
    disallow_public_id: true,
    use_filename: true,
    unique_filename: true,
    overwrite: false,
    folder: "michevox",
  };

  try {
    await cloudinaryRequest({
      method: "GET",
      pathname: `/upload_presets/${encodeURIComponent(presetName)}`,
    });

    await cloudinaryRequest({
      method: "PUT",
      pathname: `/upload_presets/${encodeURIComponent(presetName)}`,
      body: config,
    });

    console.log(`Preset Cloudinary mis à jour : ${presetName}`);
  } catch (error) {
    if (error.status !== 404) throw error;

    await cloudinaryRequest({
      method: "POST",
      pathname: "/upload_presets",
      body: config,
    });

    console.log(`Preset Cloudinary créé : ${presetName}`);
  }
}

ensureUploadPreset().catch((error) => {
  console.error(`Erreur Cloudinary: ${error.message}`);
  if (error.cause?.message) {
    console.error(`Cause: ${error.cause.message}`);
  }
  if (error.cause?.code) {
    console.error(`Code: ${error.cause.code}`);
  }
  process.exit(1);
});
