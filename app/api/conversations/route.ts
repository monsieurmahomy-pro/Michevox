import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUserFromCookie } from "@/lib/current-user";
import { getAccountOwnerId } from "@/lib/account";

export async function GET(request: Request) {
  const currentUser = await getCurrentUserFromCookie();
  if (!currentUser) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  const ownerId = await getAccountOwnerId(currentUser.userId);

  const { searchParams } = new URL(request.url);
  const shopId = searchParams.get("shopId");
  const limit = Math.min(Number(searchParams.get("limit") ?? 80) || 80, 150);

  const contacts = await prisma.contact.findMany({
    where: {
      userId: ownerId,
      ...(shopId ? { shopId } : {}),
    },
    orderBy: { lastContact: "desc" },
    take: limit,
  });

  const contactIds = contacts.map((c) => c.id);
  const messages = await prisma.chatMessage.findMany({
    where: { contactId: { in: contactIds } },
    orderBy: { createdAt: "desc" },
    select: {
      contactId: true,
      body: true,
      createdAt: true,
      direction: true,
      messageType: true,
    },
  });

  const lastMessageByContact = new Map<string, (typeof messages)[number]>();
  const unreadByContact = new Map<string, number>();
  const lastReadByContact = new Map(contacts.map((c) => [c.id, c.lastReadAt ?? new Date(0)]));

  for (const message of messages) {
    if (!lastMessageByContact.has(message.contactId)) {
      lastMessageByContact.set(message.contactId, message);
    }
    if (
      message.direction === "inbound" &&
      message.createdAt > (lastReadByContact.get(message.contactId) ?? new Date(0))
    ) {
      unreadByContact.set(message.contactId, (unreadByContact.get(message.contactId) ?? 0) + 1);
    }
  }

  const conversations = contacts.map((c) => {
      const lastMsg = lastMessageByContact.get(c.id);
      return {
        id: c.id,
        name: c.name,
        phone: c.phone,
        shopId: c.shopId,
        lastMessage: lastMsg?.body ?? null,
        lastMessageAt: lastMsg?.createdAt?.toISOString() ?? null,
        lastDirection: lastMsg?.direction ?? null,
        lastMessageType: lastMsg?.messageType ?? null,
        unread: unreadByContact.get(c.id) ?? 0,
      };
    });

  return NextResponse.json({ conversations });
}
