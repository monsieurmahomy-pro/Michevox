import { getWhatsAppConfigForShop } from "@/lib/whatsapp-config";
import { formatPhoneForWhatsApp } from "@/lib/phone";

export type WaTemplateComponent = {
  type: string;
  text?: string;
  format?: string;
};

export type WaMessageTemplate = {
  name: string;
  language: string;
  status: string;
  category?: string;
  components?: WaTemplateComponent[];
};

/** Liste les modèles approuvés sur le compte WhatsApp Business (Meta). */
export async function listWhatsAppTemplates(shopId?: string | null) {
  const config = await getWhatsAppConfigForShop(shopId);
  const wabaId = process.env.WHATSAPP_BUSINESS_ACCOUNT_ID?.trim();

  if (!wabaId) {
    throw new Error(
      "WHATSAPP_BUSINESS_ACCOUNT_ID manquant dans .env pour lister les modèles Meta."
    );
  }

  const url = `https://graph.facebook.com/${config.apiVersion}/${wabaId}/message_templates?limit=100`;
  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${config.accessToken}` },
  });

  const data = (await response.json()) as {
    data?: WaMessageTemplate[];
    error?: { message?: string };
  };

  if (!response.ok) {
    throw new Error(data.error?.message ?? "Impossible de charger les modèles");
  }

  return (data.data ?? []).filter((t) => t.status === "APPROVED");
}

type SendTemplateInput = {
  to: string;
  templateName: string;
  languageCode?: string;
  bodyParameters?: string[];
  shopId?: string | null;
};

/** Envoi d'un modèle WhatsApp approuvé (hors fenêtre 24h). */
export async function sendWhatsAppTemplateMessage(input: SendTemplateInput) {
  const config = await getWhatsAppConfigForShop(input.shopId);
  const to = formatPhoneForWhatsApp(input.to);
  const lang = input.languageCode ?? "fr";

  const components: Record<string, unknown>[] = [];
  if (input.bodyParameters?.length) {
    components.push({
      type: "body",
      parameters: input.bodyParameters.map((text) => ({
        type: "text",
        text,
      })),
    });
  }

  const payload: Record<string, unknown> = {
    messaging_product: "whatsapp",
    to,
    type: "template",
    template: {
      name: input.templateName,
      language: { code: lang },
      ...(components.length ? { components } : {}),
    },
  };

  const endpoint = `https://graph.facebook.com/${config.apiVersion}/${config.phoneNumberId}/messages`;
  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${config.accessToken}`,
    },
    body: JSON.stringify(payload),
  });

  const data = (await response.json()) as Record<string, unknown>;
  if (!response.ok) {
    const err = data?.error as { message?: string } | undefined;
    throw new Error(err?.message ?? "Erreur envoi modèle WhatsApp");
  }

  return data as { messages?: Array<{ id: string }> };
}
