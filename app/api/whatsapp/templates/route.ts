import { NextResponse } from "next/server";
import { getCurrentUserFromCookie } from "@/lib/current-user";
import { listWhatsAppTemplates } from "@/lib/whatsapp-templates";
import { resolveMessagingShopId } from "@/lib/whatsapp-config";

export async function GET(request: Request) {
  const user = await getCurrentUserFromCookie();
  if (!user) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });

  const shopIdParam = new URL(request.url).searchParams.get("shopId");
  const shopId = await resolveMessagingShopId(shopIdParam, user.userId);

  try {
    const templates = await listWhatsAppTemplates(shopId);
    return NextResponse.json({ templates });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Erreur";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
