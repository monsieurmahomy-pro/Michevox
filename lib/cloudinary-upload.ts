import crypto from "crypto";

type UploadResult = { secureUrl: string };

function getCloudName() {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  if (!cloudName || cloudName.includes("your-")) {
    throw new Error(
      "CLOUDINARY_CLOUD_NAME manquant dans .env (nom du cloud sur cloudinary.com/console)."
    );
  }
  return cloudName;
}

function isPresetConfigured() {
  const preset = process.env.CLOUDINARY_UPLOAD_PRESET?.trim();
  return Boolean(preset && !preset.includes("your-"));
}

function canSignedUpload() {
  const key = process.env.CLOUDINARY_API_KEY?.trim();
  const secret = process.env.CLOUDINARY_API_SECRET?.trim();
  return Boolean(key && secret && !key.includes("your-"));
}

function signParams(params: Record<string, string>, apiSecret: string) {
  const sorted = Object.keys(params)
    .sort()
    .map((k) => `${k}=${params[k]}`)
    .join("&");
  return crypto.createHash("sha1").update(sorted + apiSecret).digest("hex");
}

async function uploadUnsigned(
  cloudName: string,
  file: File,
  folder: string
): Promise<UploadResult> {
  const uploadPreset = process.env.CLOUDINARY_UPLOAD_PRESET!.trim();
  const isImage = file.type.startsWith("image/");
  const resourceType = isImage ? "image" : "raw";
  const endpoint = `https://api.cloudinary.com/v1_1/${cloudName}/${resourceType}/upload`;

  const body = new FormData();
  body.append("file", file);
  body.append("upload_preset", uploadPreset);
  body.append("folder", folder);

  const response = await fetch(endpoint, { method: "POST", body });
  const data = await response.json();

  if (!response.ok) {
    const msg = (data?.error?.message as string) ?? "Erreur Cloudinary";
    if (/preset not found/i.test(msg)) {
      throw new Error(
        `Upload preset « ${uploadPreset} » introuvable. Créez un preset **Unsigned** dans Cloudinary → Settings → Upload → Add upload preset, ou utilisez CLOUDINARY_API_KEY + CLOUDINARY_API_SECRET pour l’upload signé.`
      );
    }
    throw new Error(msg);
  }

  return { secureUrl: data.secure_url as string };
}

async function uploadSigned(
  cloudName: string,
  file: File,
  folder: string
): Promise<UploadResult> {
  const apiKey = process.env.CLOUDINARY_API_KEY!.trim();
  const apiSecret = process.env.CLOUDINARY_API_SECRET!.trim();
  const isImage = file.type.startsWith("image/");
  const resourceType = isImage ? "image" : "raw";
  const endpoint = `https://api.cloudinary.com/v1_1/${cloudName}/${resourceType}/upload`;

  const timestamp = String(Math.round(Date.now() / 1000));
  const params: Record<string, string> = { folder, timestamp };
  const signature = signParams(params, apiSecret);

  const body = new FormData();
  body.append("file", file);
  body.append("api_key", apiKey);
  body.append("timestamp", timestamp);
  body.append("signature", signature);
  body.append("folder", folder);

  const response = await fetch(endpoint, { method: "POST", body });
  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      (data?.error?.message as string) ??
        "Erreur upload Cloudinary (vérifiez API Key et API Secret)."
    );
  }

  return { secureUrl: data.secure_url as string };
}

async function postCloudinary(
  cloudName: string,
  resourceType: "image" | "raw",
  body: FormData
) {
  const endpoint = `https://api.cloudinary.com/v1_1/${cloudName}/${resourceType}/upload`;
  const response = await fetch(endpoint, { method: "POST", body });
  const data = await response.json();
  if (!response.ok) {
    const msg = (data?.error?.message as string) ?? "Erreur Cloudinary";
    throw new Error(msg);
  }
  return data.secure_url as string;
}

/** Upload depuis un buffer (webhook WhatsApp, côté serveur). */
export async function uploadBufferToCloudinary(
  buffer: Buffer,
  mimeType: string,
  folder = "michevox/messages"
): Promise<UploadResult> {
  const cloudName = getCloudName();
  const isImage = mimeType.startsWith("image/");
  const resourceType = isImage ? "image" : "raw";
  const dataUri = `data:${mimeType};base64,${buffer.toString("base64")}`;

  if (isPresetConfigured()) {
    try {
      const body = new FormData();
      body.append("file", dataUri);
      body.append("upload_preset", process.env.CLOUDINARY_UPLOAD_PRESET!.trim());
      body.append("folder", folder);
      const secureUrl = await postCloudinary(cloudName, resourceType, body);
      return { secureUrl };
    } catch (error) {
      const msg = error instanceof Error ? error.message : "";
      if (!canSignedUpload() || !/preset not found/i.test(msg)) {
        if (/preset not found/i.test(msg)) {
          throw new Error(
            `Upload preset introuvable. Voir CLOUDINARY_UPLOAD_PRESET dans .env ou utilisez API_KEY + API_SECRET.`
          );
        }
        throw error;
      }
    }
  }

  if (canSignedUpload()) {
    const apiKey = process.env.CLOUDINARY_API_KEY!.trim();
    const apiSecret = process.env.CLOUDINARY_API_SECRET!.trim();
    const timestamp = String(Math.round(Date.now() / 1000));
    const params: Record<string, string> = { folder, timestamp };
    const signature = signParams(params, apiSecret);
    const body = new FormData();
    body.append("file", dataUri);
    body.append("api_key", apiKey);
    body.append("timestamp", timestamp);
    body.append("signature", signature);
    body.append("folder", folder);
    const secureUrl = await postCloudinary(cloudName, resourceType, body);
    return { secureUrl };
  }

  throw new Error("Cloudinary non configuré pour les médias entrants.");
}

export async function uploadToCloudinary(
  file: File,
  folder = "michevox/products"
): Promise<UploadResult> {
  const cloudName = getCloudName();

  if (isPresetConfigured()) {
    try {
      return await uploadUnsigned(cloudName, file, folder);
    } catch (error) {
      const msg = error instanceof Error ? error.message : "";
      if (!canSignedUpload() || !/preset not found/i.test(msg)) {
        throw error;
      }
    }
  }

  if (canSignedUpload()) {
    return uploadSigned(cloudName, file, folder);
  }

  throw new Error(
    "Cloudinary non configuré : définissez CLOUDINARY_CLOUD_NAME + CLOUDINARY_UPLOAD_PRESET (preset Unsigned), ou CLOUDINARY_API_KEY + CLOUDINARY_API_SECRET."
  );
}
