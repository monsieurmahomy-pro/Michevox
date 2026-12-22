import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyMetaWebhookSignature } from "@/lib/whatsapp-webhook-verify";
import {
  findOrCreateContactForInbound,
  resolveWhatsAppOwnerUserId,
} from "@/lib/whatsapp-inbound";
import {
  findShopByPhoneNumberId,
  getWhatsAppConfigForShop,
} from "@/lib/whatsapp-config";
import {
  downloadWhatsAppMedia,
  persistMediaToCloudinary,
} from "@/lib/whatsapp-media";
import {
  mapWaStatusToMessageStatus,
  parseWhatsAppWebhookPayload,
} from "@/lib/whatsapp-webhook-parse";
import { processAutoReplies } from "@/lib/auto-reply";
import { runAutomations } from "@/lib/automation-engine";

export async function GET(request: NextRequest) {
  const mode = request.nextUrl.searchParams.get("hub.mode");
  const token = request.nextUrl.searchParams.get("hub.verify_token");
  const challenge = request.nextUrl.searchParams.get("hub.challenge");
  const expected = process.env.WHATSAPP_VERIFY_TOKEN;

  if (!expected) {
    return NextResponse.json(
      { error: "WHATSAPP_VERIFY_TOKEN non configuré" },
      { status: 503 }
    );
  }

  if (mode === "subscribe" && token === expected && challenge) {
    return new NextResponse(challenge, { status: 200 });
  }

  return NextResponse.json({ error: "Forbidden" }, { status: 403 });
}

async function resolveInboundContext(phoneNumberId: string | null) {
  if (phoneNumberId) {
    const shop = await findShopByPhoneNumberId(phoneNumberId);
    if (shop) {
      return {
        ownerUserId: shop.userId,
        shopId: shop.id,
        phoneNumberId,
      };
    }
  }

  const globalPhoneId = process.env.WHATSAPP_PHONE_NUMBER_ID?.trim();
  if (
    globalPhoneId &&
    phoneNumberId &&
    phoneNumberId !== globalPhoneId
  ) {
    return null;
  }

  const ownerUserId = await resolveWhatsAppOwnerUserId();
  if (!ownerUserId) return null;

  return { ownerUserId, shopId: null as string | null, phoneNumberId };
}

export async function POST(request: NextRequest) {
  const raw = await request.text();
  const appSecret = process.env.WHATSAPP_APP_SECRET?.trim();
  const requireSignature =
    process.env.NODE_ENV === "production" ||
    process.env.WHATSAPP_WEBHOOK_REQUIRE_SIGNATURE === "true";

  if (!appSecret && requireSignature) {
    return NextResponse.json({ error: "WHATSAPP_APP_SECRET non configuré" }, { status: 503 });
  }

  if (appSecret || requireSignature) {
    const sig = request.headers.get("x-hub-signature-256");
    if (!appSecret || !verifyMetaWebhookSignature(appSecret, raw, sig)) {
      return NextResponse.json({ error: "Signature invalide" }, { status: 401 });
    }
  }

  let payload: unknown;
  try {
    payload = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "JSON invalide" }, { status: 400 });
  }

  const parsed = parseWhatsAppWebhookPayload(payload);
  const ctx = await resolveInboundContext(parsed.phoneNumberId);

  if (!ctx) {
    return NextResponse.json(
      {
        ok: false,
        error:
          "Numéro WhatsApp non reconnu : associez le Phone Number ID à une boutique ou configurez WHATSAPP_PHONE_NUMBER_ID.",
      },
      { status: 503 }
    );
  }

  const { ownerUserId, shopId } = ctx;

  for (const s of parsed.statuses) {
    const mapped = mapWaStatusToMessageStatus(s.status);
    if (!mapped) continue;
    await prisma.chatMessage.updateMany({
      where: { waMessageId: s.waMessageId, userId: ownerUserId },
      data: { status: mapped },
    });
  }

  let waConfig;
  try {
    waConfig = await getWhatsAppConfigForShop(shopId);
  } catch {
    waConfig = null;
  }

  for (const m of parsed.messages) {
    if (!m.body && !m.mediaId) continue;

    if (m.waMessageId) {
      const dup = await prisma.chatMessage.findUnique({
        where: { waMessageId: m.waMessageId },
      });
      if (dup) continue;
    }

    const { contact, created: isNewContact } = await findOrCreateContactForInbound({
      ownerUserId,
      shopId,
      waIdDigits: m.fromDigits,
      profileName: parsed.profileNameByFrom[m.fromDigits],
    });
    if (isNewContact) {
      void runAutomations({
        type: "new_contact",
        userId: ownerUserId,
        contactId: contact.id,
        shopId,
      });
    }

    let mediaUrl: string | null = null;
    if (m.mediaId && waConfig) {
      try {
        const { buffer, mimeType } = await downloadWhatsAppMedia(
          waConfig,
          m.mediaId
        );
        mediaUrl = await persistMediaToCloudinary(buffer, mimeType);
      } catch {
        mediaUrl = null;
      }
    }

    await prisma.chatMessage.create({
      data: {
        contactId: contact.id,
        userId: ownerUserId,
        shopId,
        direction: "inbound",
        messageType: m.messageType,
        body: m.body,
        mediaUrl,
        mediaMimeType: m.mediaMimeType,
        mediaCaption: m.mediaCaption,
        waMessageId: m.waMessageId ?? undefined,
        status: "received",
      },
    });

    await prisma.contact.update({
      where: { id: contact.id },
      data: { lastContact: new Date() },
    });

    void runAutomations({
      type: "message_received",
      userId: ownerUserId,
      contactId: contact.id,
      shopId,
      payload: { body: m.body },
    });

    void processAutoReplies({
      userId: ownerUserId,
      shopId,
      contactId: contact.id,
      inboundBody: m.body,
      isFirstMessage: isNewContact,
    });
  }

  return NextResponse.json({ ok: true });
}
