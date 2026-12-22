import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUserFromCookie } from "@/lib/current-user";
import { sendWhatsAppTemplateMessage } from "@/lib/whatsapp-templates";
import { resolveMessagingShopId } from "@/lib/whatsapp-config";
import { getAccountOwnerId } from "@/lib/account";

const schema = z.object({
  contactId: z.string().min(1),
  shopId: z.string().optional().nullable(),
  templateName: z.string().min(1),
  languageCode: z.string().optional(),
  bodyParameters: z.array(z.string()).optional(),
});

export async function POST(request: Request) {
  const user = await getCurrentUserFromCookie();
  if (!user) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });

  const parsed = schema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Données invalides" }, { status: 400 });
  }

  const ownerId = await getAccountOwnerId(user.userId);
  const contact = await prisma.contact.findFirst({
    where: { id: parsed.data.contactId, userId: ownerId },
  });
  if (!contact) {
    return NextResponse.json({ error: "Contact introuvable" }, { status: 404 });
  }

  const effectiveShopId = await resolveMessagingShopId(
    parsed.data.shopId ?? contact.shopId,
    ownerId
  );

  try {
    const result = await sendWhatsAppTemplateMessage({
      to: contact.phone,
      templateName: parsed.data.templateName,
      languageCode: parsed.data.languageCode,
      bodyParameters: parsed.data.bodyParameters,
      shopId: effectiveShopId,
    });

    const waMessageId = result.messages?.[0]?.id ?? null;
    const body = `[Modèle] ${parsed.data.templateName}`;

    await prisma.chatMessage.create({
      data: {
        contactId: contact.id,
        userId: ownerId,
        shopId: effectiveShopId,
        direction: "outbound",
        messageType: "template",
        body,
        waMessageId,
        status: "sent",
      },
    });

    return NextResponse.json({ ok: true, waMessageId });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Erreur";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
