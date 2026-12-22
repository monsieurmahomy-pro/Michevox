import { enrichWhatsAppError } from "@/lib/whatsapp-errors";
import { formatPhoneForWhatsApp } from "@/lib/phone";
import {
  getWhatsAppConfigForShop,
  type WhatsAppRuntimeConfig,
} from "@/lib/whatsapp-config";

type SendTextInput = {
  to: string;
  body: string;
  shopId?: string | null;
};

type SendMediaInput = {
  to: string;
  shopId?: string | null;
  mediaUrl: string;
  caption?: string;
  filename?: string;
};

function extractWhatsAppApiError(data: Record<string, unknown>): string {
  const err = data?.error as Record<string, unknown> | undefined;
  if (!err) {
    return `Erreur WhatsApp API`;
  }
  const parts = [
    err.message as string | undefined,
    err.error_user_msg as string | undefined,
    err.error_user_title as string | undefined,
  ].filter(Boolean);
  const codeNum =
    typeof err.code === "number"
      ? err.code
      : typeof err.code === "string"
        ? parseInt(err.code, 10)
        : undefined;
  const code = codeNum != null && !Number.isNaN(codeNum) ? ` (#${codeNum})` : "";
  const subcode = err.error_subcode != null ? ` [${err.error_subcode}]` : "";
  const base = parts[0] ?? "Erreur WhatsApp API";
  return enrichWhatsAppError(`${base}${code}${subcode}`, codeNum);
}

async function postWhatsAppMessage(
  config: WhatsAppRuntimeConfig,
  to: string,
  payload: Record<string, unknown>
) {
  const digits = formatPhoneForWhatsApp(to);

  const endpoint = `https://graph.facebook.com/${config.apiVersion}/${config.phoneNumberId}/messages`;
  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${config.accessToken}`,
    },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      recipient_type: "individual",
      to: digits,
      ...payload,
    }),
  });

  const data = (await response.json()) as Record<string, unknown>;

  if (!response.ok) {
    throw new Error(extractWhatsAppApiError(data));
  }

  return data as {
    messages?: Array<{ id: string }>;
    contacts?: Array<{ wa_id: string }>;
  };
}

export async function sendWhatsAppTextMessage(input: SendTextInput) {
  const config = await getWhatsAppConfigForShop(input.shopId);
  return postWhatsAppMessage(config, input.to, {
    type: "text",
    text: { preview_url: false, body: input.body },
  });
}

export async function sendWhatsAppImageMessage(input: SendMediaInput) {
  const config = await getWhatsAppConfigForShop(input.shopId);
  return postWhatsAppMessage(config, input.to, {
    type: "image",
    image: {
      link: input.mediaUrl,
      ...(input.caption ? { caption: input.caption } : {}),
    },
  });
}

export async function sendWhatsAppDocumentMessage(input: SendMediaInput) {
  const config = await getWhatsAppConfigForShop(input.shopId);
  return postWhatsAppMessage(config, input.to, {
    type: "document",
    document: {
      link: input.mediaUrl,
      ...(input.filename ? { filename: input.filename } : {}),
      ...(input.caption ? { caption: input.caption } : {}),
    },
  });
}

type SendAudioInput = SendMediaInput;

export async function sendWhatsAppAudioMessage(input: SendAudioInput) {
  const config = await getWhatsAppConfigForShop(input.shopId);
  return postWhatsAppMessage(config, input.to, {
    type: "audio",
    audio: { link: input.mediaUrl },
  });
}
