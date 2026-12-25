import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePlatformAdmin } from "@/lib/admin-auth";
import { PLATFORM_OWNER_ID, WALLET_OWNER } from "@/lib/wallet/constants";

/** Soldes wallet plateforme (commission escrow) — admin uniquement. */
export async function GET() {
  const { user, error } = await requirePlatformAdmin("overview");
  if (!user) return NextResponse.json({ error }, { status: 403 });

  const wallet = await prisma.wallet.findFirst({
    where: {
      ownerType: WALLET_OWNER.PLATFORM,
      ownerId: PLATFORM_OWNER_ID,
    },
  });

  const heldOrders = await prisma.shopOrder.count({
    where: { escrowStatus: "held", paymentStatus: "paid" },
  });

  return NextResponse.json({
    wallet: wallet ?? {
      availableBalance: 0,
      pendingBalance: 0,
      lockedBalance: 0,
      currency: "XOF",
    },
    heldOrders,
  });
}
