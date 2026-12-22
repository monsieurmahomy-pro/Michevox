import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUserFromCookie } from "@/lib/current-user";
import { requireOwnedShop } from "@/lib/shop-access";
import { confirmCustomerDelivery } from "@/lib/wallet/escrow-service";

/**
 * Le vendeur enregistre une confirmation client (sans libérer les fonds).
 * Seul l'admin Michevox ou le délai automatique libère l'escrow.
 */
export async function POST(
  _request: Request,
  { params }: { params: { id: string } }
) {
  const user = await getCurrentUserFromCookie();
  if (!user) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  const order = await prisma.shopOrder.findUnique({
    where: { id: params.id },
  });
  if (!order) {
    return NextResponse.json({ error: "Commande introuvable" }, { status: 404 });
  }

  try {
    await requireOwnedShop(user.userId, order.shopId);
  } catch {
    return NextResponse.json({ error: "Boutique introuvable" }, { status: 404 });
  }

  if (order.escrowStatus !== "held") {
    return NextResponse.json(
      { error: "Aucun fonds en attente pour cette commande" },
      { status: 400 }
    );
  }

  try {
    await confirmCustomerDelivery(order.id);
    return NextResponse.json({
      ok: true,
      message:
        "Confirmation enregistrée. Les fonds seront débloqués après validation Michevox ou à l'expiration du délai client.",
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Erreur" },
      { status: 500 }
    );
  }
}
