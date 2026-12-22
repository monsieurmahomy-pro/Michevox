import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { formatConfirmWindow, formatDeliveryZoneLabel } from "@/lib/delivery-policy";
import type { DeliveryZone } from "@/lib/delivery-policy";
import { confirmCustomerDelivery } from "@/lib/wallet/escrow-service";

const schema = z.object({
  token: z.string().min(20),
});

/** Confirmation livraison par le client — fonds restent bloqués jusqu'à validation Michevox. */
export async function POST(request: Request) {
  const parsed = schema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Token invalide" }, { status: 400 });
  }

  const order = await prisma.shopOrder.findUnique({
    where: { deliveryConfirmToken: parsed.data.token },
    include: { shop: { select: { name: true } } },
  });

  if (!order) {
    return NextResponse.json({ error: "Lien invalide ou expiré" }, { status: 404 });
  }

  if (order.escrowStatus !== "held") {
    return NextResponse.json({
      ok: true,
      alreadyReleased: true,
      message: "Cette commande a déjà été finalisée.",
    });
  }

  try {
    await confirmCustomerDelivery(order.id);
    return NextResponse.json({
      ok: true,
      message:
        "Merci ! Votre confirmation est enregistrée. Les fonds seront débloqués sur le wallet du vendeur après validation par l'équipe Michevox.",
      shopName: order.shop.name,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Erreur" },
      { status: 500 }
    );
  }
}

export async function GET(request: Request) {
  const token = new URL(request.url).searchParams.get("token");
  if (!token) {
    return NextResponse.json({ error: "Token requis" }, { status: 400 });
  }

  const order = await prisma.shopOrder.findUnique({
    where: { deliveryConfirmToken: token },
    select: {
      id: true,
      customerName: true,
      totalAmount: true,
      currency: true,
      status: true,
      escrowStatus: true,
      deliveryZone: true,
      deliveryConfirmedAt: true,
      escrowAutoReleaseAt: true,
      paidAt: true,
      createdAt: true,
      shop: { select: { name: true, logoUrl: true } },
    },
  });

  if (!order) {
    return NextResponse.json({ error: "Commande introuvable" }, { status: 404 });
  }

  const zone = (order.deliveryZone === "conakry" || order.deliveryZone === "interior"
    ? order.deliveryZone
    : "interior") as DeliveryZone;

  return NextResponse.json({
    order: {
      ...order,
      deliveryZoneLabel: formatDeliveryZoneLabel(zone),
      confirmWindow: formatConfirmWindow(zone),
    },
  });
}
