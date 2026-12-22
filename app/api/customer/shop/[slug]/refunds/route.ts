import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUserFromCookie } from "@/lib/current-user";
import { requireShopCustomer } from "@/lib/shop-customer-service";
import { createRefundRequest } from "@/lib/wallet/refund-service";
import { prisma } from "@/lib/prisma";

const schema = z.object({
  orderId: z.string().min(1),
  reason: z.string().min(10, "Décrivez votre demande (10 caractères minimum)"),
});

export async function POST(
  request: Request,
  { params }: { params: { slug: string } }
) {
  const session = await getCurrentUserFromCookie();
  if (!session) return NextResponse.json({ error: "Non connecté" }, { status: 401 });

  try {
    await requireShopCustomer(session.userId, params.slug);
    const body = await request.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message }, { status: 400 });
    }

    const order = await prisma.shopOrder.findUnique({ where: { id: parsed.data.orderId } });
    if (!order || order.customerUserId !== session.userId) {
      return NextResponse.json({ error: "Commande introuvable" }, { status: 404 });
    }

    const refund = await createRefundRequest({
      orderId: parsed.data.orderId,
      customerUserId: session.userId,
      reason: parsed.data.reason,
    });
    return NextResponse.json({ refund }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Erreur";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function GET(
  _request: Request,
  { params }: { params: { slug: string } }
) {
  const session = await getCurrentUserFromCookie();
  if (!session) return NextResponse.json({ error: "Non connecté" }, { status: 401 });

  try {
    const { shop } = await requireShopCustomer(session.userId, params.slug);
    const refunds = await prisma.refundRequest.findMany({
      where: { shopId: shop.id, customerUserId: session.userId },
      orderBy: { createdAt: "desc" },
      include: { order: { select: { id: true, totalAmount: true, currency: true } } },
    });
    return NextResponse.json({ refunds });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Erreur";
    return NextResponse.json({ error: message }, { status: 403 });
  }
}
