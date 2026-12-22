import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAccountOwnerId } from "@/lib/account";
import { getCurrentUserFromCookie } from "@/lib/current-user";

export async function GET() {
  const user = await getCurrentUserFromCookie();
  if (!user) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });

  const ownerId = await getAccountOwnerId(user.userId);
  const contacts = await prisma.contact.findMany({
    where: { userId: ownerId },
    select: { id: true, lastReadAt: true },
  });

  const counts = await Promise.all(
    contacts.map((contact) =>
      prisma.chatMessage.count({
        where: {
          contactId: contact.id,
          direction: "inbound",
          createdAt: { gt: contact.lastReadAt ?? new Date(0) },
        },
      })
    )
  );

  const unread = counts.reduce((sum, count) => sum + count, 0);
  return NextResponse.json({ unread });
}
