import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUserFromCookie } from "@/lib/current-user";
import { requireOwnedShop } from "@/lib/shop-access";

const ORDER_STATUSES = [
  "pending",
  "on_hold",
  "approved",
  "rejected",
  "confirmed",
  "shipped",
  "delivery_confirmed",
  "delivered",
  "cancelled",
] as const;

const patchSchema = z.object({
  status: z.enum(ORDER_STATUSES).optional(),
  paymentStatus: z
    .enum(["unpaid", "pending", "paid", "failed", "refunded", "free"])
    .optional(),
  trackingNumber: z.string().max(80).optional().or(z.literal("")),
});

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } }
) {
  const user = await getCurrentUserFromCookie();
  if (!user) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });

  const order = await prisma.shopOrder.findUnique({
    where: { id: params.id },
    include: { shop: true },
  });
  if (!order) {
    return NextResponse.json({ error: "Commande introuvable" }, { status: 404 });
  }

  try {
    await requireOwnedShop(user.userId, order.shopId);
  } catch {
    return NextResponse.json({ error: "Boutique introuvable" }, { status: 404 });
  }

  const parsed = patchSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Données invalides" }, { status: 400 });
  }

  if (parsed.data.status === "delivered" && order.escrowStatus === "held") {
    return NextResponse.json(
      {
        error:
          "Les fonds ne peuvent être débloqués que par l'administrateur Michevox ou automatiquement après le délai de confirmation client.",
      },
      { status: 400 }
    );
  }

  if (parsed.data.status || parsed.data.paymentStatus || parsed.data.trackingNumber !== undefined) {
    await prisma.shopOrder.update({
      where: { id: params.id },
      data: {
        ...(parsed.data.status ? { status: parsed.data.status } : {}),
        ...(parsed.data.paymentStatus
          ? { paymentStatus: parsed.data.paymentStatus }
          : {}),
        ...(parsed.data.trackingNumber !== undefined
          ? { trackingNumber: parsed.data.trackingNumber.trim() || null }
          : {}),
      },
    });
  }

  const becameShipped =
    parsed.data.status === "shipped" && order.status !== "shipped";
  if (becameShipped) {
    const phone = order.customerPhone?.replace(/[^\d]/g, "") ?? "";
    try {
      const { getWhatsAppConfigStatus } = await import("@/lib/whatsapp-config");
      const { sendWhatsAppTextMessage } = await import("@/lib/whatsapp");
      const cfg = await getWhatsAppConfigStatus(order.shopId);
      if (cfg.ready && phone.length >= 8) {
        const tracking =
          parsed.data.trackingNumber?.trim() || order.trackingNumber;
        await sendWhatsAppTextMessage({
          to: phone,
          shopId: order.shopId,
          body: `Votre commande chez ${order.shop.name} est en route${
            tracking ? ` (suivi : ${tracking})` : ""
          }. Merci pour votre confiance !`,
        });
      }
    } catch (error) {
      console.warn("[order] suivi WhatsApp", error);
    }
  }

  const finalOrder = await prisma.shopOrder.findUnique({
    where: { id: params.id },
    include: { items: true },
  });

  if (!finalOrder) {
    return NextResponse.json({ error: "Commande introuvable" }, { status: 404 });
  }

  return NextResponse.json({
    order: { ...finalOrder, createdAt: finalOrder.createdAt.toISOString() },
  });
}

export async function DELETE(
  _request: Request,
  { params }: { params: { id: string } }
) {
  const user = await getCurrentUserFromCookie();
  if (!user) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });

  const order = await prisma.shopOrder.findUnique({ where: { id: params.id } });
  if (!order) {
    return NextResponse.json({ error: "Commande introuvable" }, { status: 404 });
  }

  try {
    await requireOwnedShop(user.userId, order.shopId);
  } catch {
    return NextResponse.json({ error: "Boutique introuvable" }, { status: 404 });
  }

  await prisma.shopOrder.delete({ where: { id: params.id } });
  return NextResponse.json({ ok: true });
}
