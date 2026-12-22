import { NextResponse } from "next/server";
import { getCurrentUserFromCookie } from "@/lib/current-user";
import { getAccountOwnerId } from "@/lib/account";
import {
  getWhatsAppConfigStatus,
  resolveMessagingShopId,
} from "@/lib/whatsapp-config";

export async function GET(request: Request) {
  const currentUser = await getCurrentUserFromCookie();
  if (!currentUser) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  const ownerId = await getAccountOwnerId(currentUser.userId);

  const shopIdParam = new URL(request.url).searchParams.get("shopId");
  const effectiveShopId = await resolveMessagingShopId(
    shopIdParam || null,
    ownerId
  );

  const status = await getWhatsAppConfigStatus(effectiveShopId);

  return NextResponse.json({
    ...status,
    effectiveShopId,
    requestedShopId: shopIdParam || null,
  });
}
