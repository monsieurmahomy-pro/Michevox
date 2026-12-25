import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePlatformAdmin } from "@/lib/admin-auth";
import { releaseEscrow } from "@/lib/wallet/escrow-service";

export async function POST(
  _request: Request,
  { params }: { params: { id: string } }
) {
  const { user, error } = await requirePlatformAdmin("escrow");
  if (!user) {
    return NextResponse.json({ error }, { status: 403 });
  }

  const order = await prisma.shopOrder.findUnique({
    where: { id: params.id },
    include: { escrow: true },
  });

  if (!order) {
    return NextResponse.json({ error: "Commande introuvable" }, { status: 404 });
  }

  if (order.escrowStatus !== "held") {
    return NextResponse.json(
      { error: "Cette commande n'a plus de fonds en attente" },
      { status: 400 }
    );
  }

  try {
    const result = await releaseEscrow({
      orderId: order.id,
      confirmedBy: "admin",
      releasedByUserId: user.userId,
      releaseReason: "admin",
    });
    return NextResponse.json({
      ok: true,
      escrow: result.escrow,
      message: "Fonds débloqués sur le wallet de la boutique.",
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Libération impossible" },
      { status: 500 }
    );
  }
}
