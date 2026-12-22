import { NextResponse } from "next/server";
import { getCurrentUserFromCookie } from "@/lib/current-user";
import { getAccountOwnerId } from "@/lib/account";
import {
  STOREFRONT_TEMPLATES,
  normalizeStorefrontTemplateId,
  isAllowedTemplateId,
} from "@/lib/storefront/templates";
import { getOwnedTemplateIds } from "@/lib/storefront/template-access";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  const user = await getCurrentUserFromCookie();
  if (!user) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  const shopId = new URL(request.url).searchParams.get("shopId");
  if (!shopId) {
    return NextResponse.json({ error: "shopId requis" }, { status: 400 });
  }

  const ownerId = await getAccountOwnerId(user.userId);
  const shop = await prisma.shop.findFirst({
    where: { id: shopId, userId: ownerId },
    select: {
      id: true,
      storefrontTemplateId: true,
      themeColor: true,
      themeFont: true,
      headerLayout: true,
      footerText: true,
      themeConfig: true,
    },
  });

  if (!shop) {
    return NextResponse.json({ error: "Boutique introuvable" }, { status: 404 });
  }

  const normalizedId = normalizeStorefrontTemplateId(shop.storefrontTemplateId);
  if (shop.storefrontTemplateId !== normalizedId) {
    await prisma.shop.update({
      where: { id: shopId },
      data: { storefrontTemplateId: normalizedId },
    });
    shop.storefrontTemplateId = normalizedId;
  }

  const ownedTemplateIds = (await getOwnedTemplateIds(shopId)).filter(isAllowedTemplateId);

  return NextResponse.json({
    templates: STOREFRONT_TEMPLATES.map((t) => ({
      ...t,
      owned: ownedTemplateIds.includes(t.id),
      active: normalizedId === t.id,
    })),
    shop: { ...shop, storefrontTemplateId: normalizedId },
    ownedTemplateIds,
  });
}
