import { NextResponse } from "next/server";
import { getCurrentUserFromCookie } from "@/lib/current-user";
import { prisma } from "@/lib/prisma";
import { requireShopCustomer } from "@/lib/shop-customer-service";

export async function GET(
  _request: Request,
  { params }: { params: { slug: string } }
) {
  const session = await getCurrentUserFromCookie();
  if (!session) return NextResponse.json({ error: "Non connecté" }, { status: 401 });

  try {
    const { shop } = await requireShopCustomer(session.userId, params.slug);
    const orders = await prisma.shopOrder.findMany({
      where: { shopId: shop.id, customerUserId: session.userId },
      orderBy: { createdAt: "desc" },
      take: 50,
      include: {
        items: true,
        refundRequests: { orderBy: { createdAt: "desc" }, take: 1 },
      },
    });
    return NextResponse.json({ orders });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Erreur";
    return NextResponse.json({ error: message }, { status: 403 });
  }
}
