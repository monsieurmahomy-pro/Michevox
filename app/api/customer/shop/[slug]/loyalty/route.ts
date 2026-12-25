import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUserFromCookie } from "@/lib/current-user";
import { requireShopCustomer } from "@/lib/shop-customer-service";
import { getLoyaltyBalance, LOYALTY_POINT_VALUE, LOYALTY_SPEND_PER_POINT } from "@/lib/commerce/loyalty";

export async function GET(
  _request: Request,
  { params }: { params: { slug: string } }
) {
  const session = await getCurrentUserFromCookie();
  if (!session) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });

  try {
    const { shop, membership } = await requireShopCustomer(session.userId, params.slug);
    const points = await getLoyaltyBalance(shop.id, membership.userId);
    const row = await prisma.shop.findUnique({
      where: { id: shop.id },
      select: { currency: true },
    });
    return NextResponse.json({
      points,
      pointValue: LOYALTY_POINT_VALUE,
      spendPerPoint: LOYALTY_SPEND_PER_POINT,
      currency: row?.currency ?? "XOF",
    });
  } catch {
    return NextResponse.json({ error: "Compte client requis" }, { status: 403 });
  }
}
