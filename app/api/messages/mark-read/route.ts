import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUserFromCookie } from "@/lib/current-user";
import { getAccountOwnerId } from "@/lib/account";

const schema = z.object({
  contactId: z.string().min(1),
});

export async function POST(request: Request) {
  const currentUser = await getCurrentUserFromCookie();
  if (!currentUser) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  let bodyJson: unknown;
  try {
    bodyJson = await request.json();
  } catch {
    return NextResponse.json({ error: "JSON invalide" }, { status: 400 });
  }

  const parsed = schema.safeParse(bodyJson);
  if (!parsed.success) {
    return NextResponse.json({ error: "Données invalides" }, { status: 400 });
  }

  const ownerId = await getAccountOwnerId(currentUser.userId);

  const contact = await prisma.contact.findFirst({
    where: {
      id: parsed.data.contactId,
      userId: ownerId,
    },
    select: { id: true },
  });
  if (!contact) {
    return NextResponse.json({ error: "Contact introuvable" }, { status: 404 });
  }

  await prisma.contact.update({
    where: { id: contact.id },
    data: { lastReadAt: new Date() },
  });

  return NextResponse.json({ ok: true });
}
