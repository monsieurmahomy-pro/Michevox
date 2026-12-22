import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUserFromCookie } from "@/lib/current-user";
import { getAccountOwnerId } from "@/lib/account";
import { isPlaceholderCredential } from "@/lib/phone";

/** Boutiques utilisables pour la messagerie WhatsApp (config globale ou par boutique). */
export async function GET() {
  const currentUser = await getCurrentUserFromCookie();
  if (!currentUser) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  const ownerId = await getAccountOwnerId(currentUser.userId);

  const shops = await prisma.shop.findMany({
    where: { userId: ownerId },
    orderBy: { name: "asc" },
    select: {
      id: true,
      name: true,
      slug: true,
      whatsappPhone: true,
      whatsappPhoneNumberId: true,
      whatsappAccessToken: true,
    },
  });

  const hasGlobal =
    !isPlaceholderCredential(process.env.WHATSAPP_ACCESS_TOKEN) &&
    !isPlaceholderCredential(process.env.WHATSAPP_PHONE_NUMBER_ID);

  return NextResponse.json({
    hasGlobalConfig: hasGlobal,
    shops: shops.map((s) => ({
      id: s.id,
      name: s.name,
      slug: s.slug,
      whatsappPhone: s.whatsappPhone,
      whatsappConfigured:
        !isPlaceholderCredential(s.whatsappPhoneNumberId) &&
        !isPlaceholderCredential(s.whatsappAccessToken),
    })),
  });
}
