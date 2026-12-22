import type { WhatsAppRuntimeConfig } from "@/lib/whatsapp-config";

export async function fetchWhatsAppMediaUrl(
  config: WhatsAppRuntimeConfig,
  mediaId: string
): Promise<{ url: string; mimeType: string }> {
  const meta = await fetch(
    `https://graph.facebook.com/${config.apiVersion}/${mediaId}`,
    { headers: { Authorization: `Bearer ${config.accessToken}` } }
  );
  const metaJson = (await meta.json()) as {
    url?: string;
    mime_type?: string;
    error?: { message?: string };
  };
  if (!meta.ok || !metaJson.url) {
    throw new Error(metaJson.error?.message ?? "Média WhatsApp introuvable");
  }
  return {
    url: metaJson.url,
    mimeType: metaJson.mime_type ?? "application/octet-stream",
  };
}

export async function downloadWhatsAppMedia(
  config: WhatsAppRuntimeConfig,
  mediaId: string
): Promise<{ buffer: Buffer; mimeType: string }> {
  const { url, mimeType } = await fetchWhatsAppMediaUrl(config, mediaId);
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${config.accessToken}` },
  });
  if (!res.ok) {
    throw new Error(`Téléchargement média WhatsApp (${res.status})`);
  }
  const arrayBuffer = await res.arrayBuffer();
  return { buffer: Buffer.from(arrayBuffer), mimeType };
}

export async function persistMediaToCloudinary(
  buffer: Buffer,
  mimeType: string,
  folder = "michevox/messages"
): Promise<string> {
  const { uploadBufferToCloudinary } = await import("@/lib/cloudinary-upload");
  const { secureUrl } = await uploadBufferToCloudinary(buffer, mimeType, folder);
  return secureUrl;
}
