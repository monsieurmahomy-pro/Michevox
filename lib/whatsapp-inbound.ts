import { prisma } from "@/lib/prisma";
import { normalizePhoneDigits } from "@/lib/phone";

export async function resolveWhatsAppOwnerUserId(): Promise<string | null> {
  const explicit = process.env.WHATSAPP_OWNER_USER_ID?.trim();
  if (explicit) return explicit;

  const count = await prisma.user.count();
  if (count === 1) {
    const u = await prisma.user.findFirst({ select: { id: true } });
    return u?.id ?? null;
  }

  return null;
}

export async function findContactByPhoneDigits(
  userId: string,
  digits: string,
  shopId?: string | null
) {
  const contacts = await prisma.contact.findMany({
    where: {
      userId,
      ...(shopId ? { shopId } : {}),
    },
    select: { id: true, phone: true, name: true, shopId: true },
  });
  return contacts.find((c) => normalizePhoneDigits(c.phone) === digits) ?? null;
}

export async function findOrCreateContactForInbound(input: {
  ownerUserId: string;
  shopId?: string | null;
  waIdDigits: string;
  profileName?: string | null;
}): Promise<{ contact: Awaited<ReturnType<typeof prisma.contact.create>>; created: boolean }> {
  const existing = await findContactByPhoneDigits(
    input.ownerUserId,
    input.waIdDigits,
    input.shopId
  );
  if (existing) {
    await prisma.contact.update({
      where: { id: existing.id },
      data: { lastContact: new Date(), source: "whatsapp" },
    });
    const contact = await prisma.contact.findUniqueOrThrow({
      where: { id: existing.id },
    });
    return { contact, created: false };
  }

  const contact = await prisma.contact.create({
    data: {
      userId: input.ownerUserId,
      shopId: input.shopId ?? null,
      name: input.profileName?.trim() || `WhatsApp ${input.waIdDigits}`,
      phone: input.waIdDigits,
      source: "whatsapp",
      lastContact: new Date(),
    },
  });
  return { contact, created: true };
}
