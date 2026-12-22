import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUserFromCookie } from "@/lib/current-user";
import { getAccountOwnerId } from "@/lib/account";
import { signShopPreviewToken } from "@/lib/storefront/preview-token";

const schema = z.object({ shopId: z.string().min(1) });

export async function POST(request: Request) {
  const user = await getCurrentUserFromCookie();
  if (!user) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  const body = await request.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "shopId requis" }, { status: 400 });
  }

  const ownerId = await getAccountOwnerId(user.userId);
  const shop = await prisma.shop.findFirst({
    where: { id: parsed.data.shopId, userId: ownerId },
    select: { id: true, slug: true },
  });
  if (!shop) {
    return NextResponse.json({ error: "Boutique introuvable" }, { status: 404 });
  }

  const token = await signShopPreviewToken(shop.id, ownerId);
  const appBase = process.env.APP_BASE_URL ?? "http://localhost:3000";
  const previewUrl = `${appBase}/shop/${shop.slug}?preview=${encodeURIComponent(token)}`;

  return NextResponse.json({ previewUrl, token });
}
