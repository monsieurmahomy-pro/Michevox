import { prisma } from "@/lib/prisma";
import { callOpenAiChat, isOpenAiConfigured } from "@/lib/openai-client";
import { MICHEVOX_PLATFORM_KNOWLEDGE, MAHOMY_IDENTITY } from "@/lib/mahomy/platform-knowledge";
import { buildMahomyShopContext } from "@/lib/mahomy/shop-context";

const NEGOTIATION_PATTERN =
  /n[ée]goci|rabais|r[ée]duction|remise|moins cher|discount|baisser.{0,20}prix|prix.{0,20}(bas|inf[ée]rieur|r[ée]duit)|tarif.{0,20}(sp[ée]cial|n[ée]goci)|faire un prix|dernier prix|prix final|contre-offre|escompte/i;

export function isNegotiationMessage(text: string) {
  return NEGOTIATION_PATTERN.test(text.toLowerCase());
}

export function buildHandoffReply(shopName: string, whatsappPhone?: string | null) {
  const wa = whatsappPhone?.replace(/[^\d+]/g, "");
  const waLink = wa ? `https://wa.me/${wa.replace(/^\+/, "")}` : null;
  return [
    `Pour discuter d'un **prix spécial** ou d'une négociation, je vous mets en relation avec un **conseiller humain** de ${shopName}.`,
    waLink
      ? `Contactez l'équipe sur WhatsApp : ${waLink}`
      : "Un agent commercial vous répondra sous peu via la messagerie de la boutique.",
    "Je ne suis pas habilité à modifier les tarifs — seul un humain peut finaliser une négociation.",
  ].join("\n\n");
}

type ChatTurn = { role: "user" | "assistant"; content: string };

export async function mahomyChat(input: {
  shopSlug: string;
  message: string;
  history: ChatTurn[];
  customerUserId?: string | null;
  customerName?: string | null;
  contactId?: string | null;
}) {
  const { shop, contextText, whatsappPhone, shopOwnerUserId, shopId } =
    await buildMahomyShopContext({
      shopSlug: input.shopSlug,
      customerUserId: input.customerUserId,
    });

  if (isNegotiationMessage(input.message)) {
    if (input.contactId) {
      await prisma.contact.update({
        where: { id: input.contactId },
        data: {
          tags: "client-boutique,mahomy-handoff",
          notes: `[Mahomy] Négociation demandée le ${new Date().toISOString()}`,
          lastContact: new Date(),
        },
      });
    }

    await prisma.appNotification.create({
      data: {
        userId: shopOwnerUserId,
        type: "shop",
        title: `Négociation — ${shop.name}`,
        body: `${input.customerName ?? "Client"} : ${input.message.slice(0, 200)}`,
        href: "/dashboard/messages",
        metadata: JSON.stringify({ shopId, contactId: input.contactId }),
      },
    });

    return {
      reply: buildHandoffReply(shop.name, whatsappPhone),
      handoff: true as const,
      agent: "human" as const,
    };
  }

  const systemPrompt = [
    MAHOMY_IDENTITY,
    `Tu représentes UNIQUEMENT la boutique « ${shop.name} » sur Michevox.`,
    "Règles :",
    "- Ne jamais parler d'autres boutiques ou comparer avec d'autres vendeurs.",
    "- Si on demande Michevox, Michel MAHOMY ou la politique plateforme : réponds avec les infos fournies.",
    "- Pour commander : le client doit avoir un compte sur cette vitrine et payer via LengoPay.",
    "- Si tu ne sais pas : propose WhatsApp ou un conseiller humain.",
    "- Réponses courtes (3-6 phrases max sauf liste produits).",
    "",
    contextText,
    "",
    MICHEVOX_PLATFORM_KNOWLEDGE,
    input.customerName ? `\nClient connecté : ${input.customerName}` : "\nClient visiteur (non connecté).",
  ].join("\n");

  let reply: string;
  let degraded = false;
  let warning: string | undefined;

  if (!isOpenAiConfigured()) {
    reply = fallbackMahomyReply(input.message, shop.name, whatsappPhone);
    degraded = true;
  } else {
    const settings = await prisma.aiSettings.findUnique({
      where: { userId: shopOwnerUserId },
    });
    const model = settings?.model || "gpt-4o-mini";

    const messages = [
      { role: "system" as const, content: systemPrompt },
      ...input.history.slice(-10).map((h) => ({
        role: h.role as "user" | "assistant",
        content: h.content,
      })),
      { role: "user" as const, content: input.message },
    ];

    const aiResult = await callOpenAiChat({
      model,
      messages,
      maxTokens: 700,
      temperature: 0.6,
    });

    if (aiResult.ok) {
      reply = aiResult.text;
    } else {
      reply = fallbackMahomyReply(input.message, shop.name, whatsappPhone);
      degraded = true;
      warning = aiResult.error;
    }
  }

  if (input.contactId) {
    await prisma.chatMessage.create({
      data: {
        contactId: input.contactId,
        userId: shopOwnerUserId,
        shopId,
        direction: "inbound",
        channel: "mahomy",
        body: input.message.trim(),
        status: "received",
      },
    });
    await prisma.chatMessage.create({
      data: {
        contactId: input.contactId,
        userId: shopOwnerUserId,
        shopId,
        direction: "outbound",
        channel: "mahomy",
        body: reply,
        status: "sent",
      },
    });
    await prisma.contact.update({
      where: { id: input.contactId },
      data: { lastContact: new Date() },
    });
  }

  return {
    reply,
    handoff: false as const,
    agent: "mahomy" as const,
    degraded,
    warning,
  };
}

function fallbackMahomyReply(message: string, shopName: string, whatsapp?: string | null) {
  const lower = message.toLowerCase();
  if (lower.includes("michevox") || lower.includes("koimpah") || lower.includes("michel") || lower.includes("mahomy")) {
    return `Je suis Mahomy, assistant de ${shopName} sur **Michevox**. Michevox est une plateforme créée par **Michel MAHOMY** pour vendre en ligne avec paiement LengoPay et escrow sécurisé (commission 5 %). Comment puis-je vous aider sur ${shopName} ?`;
  }
  if (lower.includes("paiement") || lower.includes("lengopay") || lower.includes("escrow")) {
    return `Sur ${shopName}, vous payez via **LengoPay** (Mobile Money). Les fonds sont en escrow jusqu'à confirmation de livraison (3 j Conakry / 7 j intérieur). Créez un compte sur cette vitrine pour commander.`;
  }
  if (lower.includes("livraison") || lower.includes("politique")) {
    return `Politique Michevox : après paiement, confirmez la réception via le lien reçu. Conakry : 3 jours ; intérieur : 7 jours. Sans confirmation, déblocage auto au vendeur. Des questions sur un produit de ${shopName} ?`;
  }
  const wa = whatsapp?.replace(/[^\d]/g, "");
  return `Bonjour ! Je suis **Mahomy**, assistant de ${shopName}. Je peux vous renseigner sur nos produits, commandes et le paiement Michevox.${wa ? ` WhatsApp : https://wa.me/${wa}` : ""} Que souhaitez-vous savoir ?`;
}
