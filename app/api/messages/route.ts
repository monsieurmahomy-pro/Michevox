import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUserFromCookie } from "@/lib/current-user";
import {
  sendWhatsAppAudioMessage,
  sendWhatsAppDocumentMessage,
  sendWhatsAppImageMessage,
  sendWhatsAppTextMessage,
} from "@/lib/whatsapp";
import { resolveMessagingShopId } from "@/lib/whatsapp-config";
import {
  assertCanSendMessage,
  recordSentMessage,
  waitHumanDelay,
} from "@/lib/anti-ban";
import { getAccountOwnerId } from "@/lib/account";
import { isAllowedMediaUrl } from "@/lib/allowed-media";
import { getRequestIp, rateLimit } from "@/lib/rate-limit";

const sendSchema = z
  .object({
    contactId: z.string().min(1),
    shopId: z.string().optional().nullable(),
    body: z.string().max(4096).optional(),
    messageType: z.enum(["text", "image", "document", "audio"]).default("text"),
    mediaUrl: z
      .string()
      .url()
      .refine(isAllowedMediaUrl, "URL média non autorisée")
      .optional(),
    filename: z.string().max(255).optional(),
  })
  .superRefine((data, ctx) => {
    if (data.messageType === "text") {
      if (!data.body?.trim()) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Le message ne peut pas être vide",
          path: ["body"],
        });
      }
    } else if (
      data.messageType === "image" ||
      data.messageType === "document" ||
      data.messageType === "audio"
    ) {
      if (!data.mediaUrl) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "URL média requise pour une pièce jointe",
          path: ["mediaUrl"],
        });
      }
    }
  });

export async function GET(request: Request) {
  const currentUser = await getCurrentUserFromCookie();
  if (!currentUser) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  const ownerId = await getAccountOwnerId(currentUser.userId);

  const { searchParams } = new URL(request.url);
  const contactId = searchParams.get("contactId");
  if (!contactId) {
    return NextResponse.json(
      { error: "Paramètre contactId requis" },
      { status: 400 }
    );
  }

  const contact = await prisma.contact.findFirst({
    where: { id: contactId, userId: ownerId },
    select: { id: true },
  });
  if (!contact) {
    return NextResponse.json({ error: "Contact introuvable" }, { status: 404 });
  }

  const messages = await prisma.chatMessage.findMany({
    where: { contactId, userId: ownerId },
    orderBy: { createdAt: "asc" },
    select: {
      id: true,
      direction: true,
      messageType: true,
      body: true,
      mediaUrl: true,
      mediaMimeType: true,
      mediaCaption: true,
      status: true,
      createdAt: true,
    },
  });

  return NextResponse.json({
    messages: messages.map((m) => ({
      ...m,
      createdAt: m.createdAt.toISOString(),
    })),
  });
}

export async function POST(request: Request) {
  const currentUser = await getCurrentUserFromCookie();
  if (!currentUser) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  const limited = rateLimit(
    `wa-send:${currentUser.userId}:${getRequestIp(request)}`,
    40,
    5 * 60 * 1000
  );
  if (!limited.ok) {
    return NextResponse.json(
      { error: "Trop de messages envoyés. Patientez quelques minutes." },
      { status: 429, headers: { "Retry-After": String(limited.retryAfter) } }
    );
  }

  let bodyJson: unknown;
  try {
    bodyJson = await request.json();
  } catch {
    return NextResponse.json({ error: "JSON invalide" }, { status: 400 });
  }

  const parsed = sendSchema.safeParse(bodyJson);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Données invalides" },
      { status: 400 }
    );
  }

  const ownerId = await getAccountOwnerId(currentUser.userId);

  const { contactId, shopId, messageType, mediaUrl, filename } = parsed.data;
  const body = parsed.data.body?.trim() ?? "";

  const contact = await prisma.contact.findFirst({
    where: { id: contactId, userId: ownerId },
  });
  if (!contact) {
    return NextResponse.json({ error: "Contact introuvable" }, { status: 404 });
  }

  const requestedShopId = shopId ?? contact.shopId ?? null;
  const effectiveShopId = await resolveMessagingShopId(
    requestedShopId,
    ownerId
  );

  if (requestedShopId && !effectiveShopId) {
    const shop = await prisma.shop.findFirst({
      where: { id: requestedShopId, userId: ownerId },
    });
    if (!shop) {
      return NextResponse.json({ error: "Boutique introuvable" }, { status: 404 });
    }
  }

  const displayBody =
    messageType === "text"
      ? body
      : body ||
        (messageType === "image"
          ? "[Image]"
          : messageType === "audio"
            ? "[Audio]"
            : filename || "[Document]");

  try {
    const { getWhatsAppConfigStatus } = await import("@/lib/whatsapp-config");
    const cfg = await getWhatsAppConfigStatus(effectiveShopId);
    if (!cfg.ready) {
      return NextResponse.json({ error: cfg.reason }, { status: 400 });
    }

    await assertCanSendMessage({
      userId: ownerId,
      shopId: effectiveShopId,
    });
    await waitHumanDelay(2, 6);

    let apiResult;
    if (messageType === "image" && mediaUrl) {
      apiResult = await sendWhatsAppImageMessage({
        to: contact.phone,
        shopId: effectiveShopId,
        mediaUrl,
        caption: body || undefined,
      });
    } else if (messageType === "document" && mediaUrl) {
      apiResult = await sendWhatsAppDocumentMessage({
        to: contact.phone,
        shopId: effectiveShopId,
        mediaUrl,
        caption: body || undefined,
        filename,
      });
    } else if (messageType === "audio" && mediaUrl) {
      apiResult = await sendWhatsAppAudioMessage({
        to: contact.phone,
        shopId: effectiveShopId,
        mediaUrl,
      });
    } else {
      apiResult = await sendWhatsAppTextMessage({
        to: contact.phone,
        body,
        shopId: effectiveShopId,
      });
    }

    const waMessageId = apiResult.messages?.[0]?.id ?? null;

    await recordSentMessage({
      userId: ownerId,
      shopId: effectiveShopId,
    });

    await prisma.chatMessage.create({
      data: {
        contactId,
        userId: ownerId,
        shopId: effectiveShopId,
        direction: "outbound",
        messageType,
        body: displayBody,
        mediaUrl: mediaUrl ?? null,
        mediaCaption: body || null,
        waMessageId,
        status: "sent",
      },
    });

    await prisma.contact.update({
      where: { id: contactId },
      data: {
        lastContact: new Date(),
        ...(effectiveShopId && !contact.shopId ? { shopId: effectiveShopId } : {}),
      },
    });

    await prisma.activityLog.create({
      data: {
        type: "message_sent",
        description: `Message WhatsApp (${messageType}) envoyé à ${contact.name}`,
        metadata: JSON.stringify({ contactId, waMessageId, messageType }),
        userId: currentUser.userId,
      },
    });

    return NextResponse.json({ ok: true, waMessageId });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Erreur d'envoi WhatsApp";

    await prisma.chatMessage.create({
      data: {
        contactId,
        userId: ownerId,
        shopId: effectiveShopId,
        direction: "outbound",
        messageType,
        body: displayBody,
        mediaUrl: mediaUrl ?? null,
        status: "failed",
      },
    });

    return NextResponse.json({ error: message }, { status: 502 });
  }
}
