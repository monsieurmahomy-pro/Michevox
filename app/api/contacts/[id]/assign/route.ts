import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUserFromCookie } from "@/lib/current-user";
import { getAccountOwnerId } from "@/lib/account";

const schema = z.object({
  assignedToUserId: z.string().nullable(),
  status: z.enum(["open", "pending", "resolved"]).optional(),
  priority: z.enum(["low", "normal", "high"]).optional(),
});

export async function POST(
  request: Request,
  { params }: { params: { id: string } }
) {
  const user = await getCurrentUserFromCookie();
  if (!user) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });

  const ownerId = await getAccountOwnerId(user.userId);

  const contact = await prisma.contact.findFirst({
    where: { id: params.id, userId: ownerId },
  });
  if (!contact) {
    return NextResponse.json({ error: "Contact introuvable" }, { status: 404 });
  }

  const parsed = schema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Données invalides" }, { status: 400 });
  }

  const { assignedToUserId, status, priority } = parsed.data;

  await prisma.contact.update({
    where: { id: contact.id },
    data: { assignedToUserId },
  });

  if (assignedToUserId) {
    await prisma.conversationAssignment.upsert({
      where: { contactId: contact.id },
      create: {
        contactId: contact.id,
        assignedToId: assignedToUserId,
        shopId: contact.shopId,
        status: status ?? "open",
        priority: priority ?? "normal",
      },
      update: {
        assignedToId: assignedToUserId,
        ...(status ? { status } : {}),
        ...(priority ? { priority } : {}),
      },
    });
  } else {
    await prisma.conversationAssignment.deleteMany({
      where: { contactId: contact.id },
    });
  }

  return NextResponse.json({ ok: true });
}
