import { prisma } from "@/lib/prisma";
import { isPlaceholderCredential } from "@/lib/phone";

export type WhatsAppRuntimeConfig = {
  accessToken: string;
  phoneNumberId: string;
  apiVersion: string;
  shopId: string | null;
  source: "shop" | "global";
};

function shopHasValidCredentials(shop: {
  whatsappPhoneNumberId: string | null;
  whatsappAccessToken: string | null;
}) {
  return (
    !isPlaceholderCredential(shop.whatsappPhoneNumberId) &&
    !isPlaceholderCredential(shop.whatsappAccessToken)
  );
}

/** N'utilise la boutique que si Phone Number ID + token sont réellement renseignés. */
export async function resolveMessagingShopId(
  requestedShopId: string | null | undefined,
  userId: string
): Promise<string | null> {
  if (!requestedShopId) return null;

  const shop = await prisma.shop.findFirst({
    where: { id: requestedShopId, userId },
    select: { whatsappPhoneNumberId: true, whatsappAccessToken: true },
  });

  if (!shop || !shopHasValidCredentials(shop)) return null;
  return requestedShopId;
}

export async function getWhatsAppConfigForShop(
  shopId: string | null | undefined
): Promise<WhatsAppRuntimeConfig> {
  const apiVersion = process.env.WHATSAPP_API_VERSION ?? "v20.0";

  if (shopId) {
    const shop = await prisma.shop.findUnique({
      where: { id: shopId },
      select: {
        id: true,
        whatsappPhoneNumberId: true,
        whatsappAccessToken: true,
      },
    });

    if (shop) {
      const hasPartial =
        Boolean(shop.whatsappPhoneNumberId?.trim()) ||
        Boolean(shop.whatsappAccessToken?.trim());

      if (shopHasValidCredentials(shop)) {
        return {
          accessToken: shop.whatsappAccessToken!.trim(),
          phoneNumberId: shop.whatsappPhoneNumberId!.trim(),
          apiVersion,
          shopId: shop.id,
          source: "shop",
        };
      }

      if (hasPartial) {
        throw new Error(
          "WhatsApp boutique incomplet : renseignez Phone Number ID et token valides dans la boutique, ou choisissez « Configuration globale »."
        );
      }
    }
  }

  const accessToken = process.env.WHATSAPP_ACCESS_TOKEN?.trim();
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID?.trim();

  if (
    isPlaceholderCredential(accessToken) ||
    isPlaceholderCredential(phoneNumberId)
  ) {
    throw new Error(
      "Configuration WhatsApp globale manquante : définissez WHATSAPP_ACCESS_TOKEN et WHATSAPP_PHONE_NUMBER_ID dans le fichier .env."
    );
  }

  if (!accessToken || !phoneNumberId) {
    throw new Error(
      "Configuration WhatsApp manquante : renseignez la boutique (Phone Number ID + token) ou les variables WHATSAPP_* dans .env."
    );
  }

  return {
    accessToken,
    phoneNumberId,
    apiVersion,
    shopId: shopId ?? null,
    source: "global",
  };
}

export async function getWhatsAppConfigStatus(shopId?: string | null) {
  try {
    const config = await getWhatsAppConfigForShop(shopId ?? null);
    return {
      ready: true as const,
      source: config.source,
      phoneNumberId: config.phoneNumberId,
    };
  } catch (error) {
    return {
      ready: false as const,
      reason:
        error instanceof Error ? error.message : "Configuration WhatsApp invalide",
    };
  }
}

export async function findShopByPhoneNumberId(
  phoneNumberId: string
): Promise<{ id: string; userId: string } | null> {
  const shop = await prisma.shop.findFirst({
    where: { whatsappPhoneNumberId: phoneNumberId },
    select: { id: true, userId: true },
  });
  return shop;
}
