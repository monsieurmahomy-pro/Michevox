import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";
import {
  computeEscrowAutoReleaseAt,
  resolveDeliveryZone,
  type DeliveryZone,
} from "@/lib/delivery-policy";
import {
  ESCROW_STATUS,
  TX_TYPES,
  splitPaymentAmount,
  roundMoney,
  type BalanceBucket,
} from "@/lib/wallet/constants";
import { createLedgerTransaction } from "@/lib/wallet/ledger-service";
import {
  creditBucket,
  debitBucket,
  getOrCreateClearingWallet,
  getOrCreatePlatformWallet,
  getOrCreateShopWallet,
} from "@/lib/wallet/wallet-service";
import { logFinancialAudit } from "@/lib/wallet/audit";
import { notifyPlatformAdmins } from "@/lib/notifications";

const ESCROW_BUCKET: BalanceBucket = "locked";

async function debitEscrowBucket(
  tx: Prisma.TransactionClient,
  walletId: string,
  amount: number
) {
  const wallet = await tx.wallet.findUnique({ where: { id: walletId } });
  if (!wallet) throw new Error("Wallet introuvable");
  const amt = roundMoney(amount);
  if (wallet.lockedBalance >= amt) {
    await debitBucket(tx, walletId, "locked", amt);
    return;
  }
  if (wallet.pendingBalance >= amt) {
    await debitBucket(tx, walletId, "pending", amt);
    return;
  }
  throw new Error("Solde escrow insuffisant pour débit");
}

function resolveOrderDeliveryZone(order: {
  deliveryZone: string | null;
  deliveryCity: string | null;
  notes: string | null;
}): DeliveryZone {
  if (order.deliveryZone === "conakry" || order.deliveryZone === "interior") {
    return order.deliveryZone;
  }
  return resolveDeliveryZone(order.deliveryCity, order.notes);
}

/**
 * Place les fonds en escrow après paiement LengoPay validé.
 * Vendeur + plateforme : bucket locked (non retirable).
 */
export async function holdEscrowFromPayment(input: {
  orderId: string;
  paymentReference: string;
  idempotencyKey: string;
}) {
  return prisma.$transaction(async (tx) => {
    const existingEvent = await tx.paymentWebhookEvent.findUnique({
      where: { idempotencyKey: input.idempotencyKey },
    });
    if (existingEvent) {
      const escrow = await tx.orderEscrow.findUnique({
        where: { orderId: input.orderId },
      });
      return { escrow, duplicate: true };
    }

    const order = await tx.shopOrder.findUnique({
      where: { id: input.orderId },
      include: { shop: { select: { id: true, name: true, slug: true } } },
    });
    if (!order) throw new Error("Commande introuvable");
    if (order.escrowStatus === ESCROW_STATUS.HELD) {
      return {
        escrow: await tx.orderEscrow.findUnique({ where: { orderId: order.id } }),
        duplicate: true,
      };
    }

    const total = roundMoney(order.totalAmount);
    if (total <= 0) {
      return { escrow: null, skipped: true };
    }

    const { platformFee, sellerAmount } = splitPaymentAmount(total);
    const paidAt = new Date();
    const zone = resolveOrderDeliveryZone(order);
    const escrowAutoReleaseAt = computeEscrowAutoReleaseAt(paidAt, zone);

    const sellerWallet = await getOrCreateShopWallet(tx, order.shopId, order.currency);
    const platformWallet = await getOrCreatePlatformWallet(tx, order.currency);
    const clearingWallet = await getOrCreateClearingWallet(tx, order.currency);

    const escrow = await tx.orderEscrow.upsert({
      where: { orderId: order.id },
      create: {
        orderId: order.id,
        shopId: order.shopId,
        totalAmount: total,
        sellerAmount,
        platformFee,
        currency: order.currency,
        status: "held",
        heldAt: paidAt,
        paymentReference: input.paymentReference,
      },
      update: {},
    });

    await createLedgerTransaction(tx, {
      type: TX_TYPES.ESCROW_HOLD,
      amount: total,
      currency: order.currency,
      description: `Escrow commande ${order.id}`,
      orderId: order.id,
      shopId: order.shopId,
      idempotencyKey: `escrow-hold-${input.idempotencyKey}`,
      sourceWalletId: clearingWallet.id,
      destWalletId: sellerWallet.id,
      lines: [
        {
          walletId: clearingWallet.id,
          entryType: "debit",
          balanceBucket: "available",
          amount: total,
        },
        {
          walletId: sellerWallet.id,
          entryType: "credit",
          balanceBucket: ESCROW_BUCKET,
          amount: sellerAmount,
        },
        {
          walletId: platformWallet.id,
          entryType: "credit",
          balanceBucket: ESCROW_BUCKET,
          amount: platformFee,
        },
      ],
    });

    await debitBucket(tx, clearingWallet.id, "available", total);
    await creditBucket(tx, sellerWallet.id, ESCROW_BUCKET, sellerAmount);
    if (platformFee > 0) {
      await creditBucket(tx, platformWallet.id, ESCROW_BUCKET, platformFee);
    }

    await tx.shopOrder.update({
      where: { id: order.id },
      data: {
        escrowStatus: ESCROW_STATUS.HELD,
        platformFee,
        sellerNetAmount: sellerAmount,
        paymentStatus: "paid",
        paidAt,
        deliveryZone: zone,
        escrowAutoReleaseAt,
        status: order.status === "pending" ? "confirmed" : order.status,
      },
    });

    await tx.paymentWebhookEvent.create({
      data: {
        provider: "lengopay",
        idempotencyKey: input.idempotencyKey,
        payload: JSON.stringify({
          orderId: order.id,
          paymentReference: input.paymentReference,
        }),
      },
    });

    await logFinancialAudit({
      action: "escrow_hold",
      entityType: "order",
      entityId: order.id,
      metadata: { total, sellerAmount, platformFee, zone, escrowAutoReleaseAt },
    });

    void notifyPlatformAdmins({
      type: "escrow",
      title: `Nouvelle vente — ${order.shop.name}`,
      body: `${total} ${order.currency} — fonds en attente de validation`,
      href: "/kp-admin/escrow",
      metadata: { orderId: order.id, shopId: order.shopId },
    });

    return { escrow, duplicate: false };
  });
}

/**
 * Le client confirme la réception — fonds restent bloqués jusqu'à validation admin
 * (ou libération automatique à la date limite si pas de confirmation).
 */
export async function confirmCustomerDelivery(orderId: string) {
  const order = await prisma.shopOrder.findUnique({
    where: { id: orderId },
    include: { shop: { select: { name: true } } },
  });
  if (!order) throw new Error("Commande introuvable");
  if (order.escrowStatus !== ESCROW_STATUS.HELD) {
    return { alreadyDone: true };
  }

  const now = new Date();
  await prisma.shopOrder.update({
    where: { id: orderId },
    data: {
      deliveryConfirmedAt: now,
      deliveryConfirmedBy: "customer",
      status: "delivery_confirmed",
    },
  });

  await logFinancialAudit({
    action: "delivery_confirmed_customer",
    entityType: "order",
    entityId: orderId,
  });

  void notifyPlatformAdmins({
    type: "delivery",
    title: `Réception confirmée — ${order.shop.name}`,
    body: `${order.customerName} a confirmé la livraison. Validez le déblocage des fonds.`,
    href: "/kp-admin/escrow",
    metadata: { orderId },
  });

  return { alreadyDone: false };
}

/**
 * Libération escrow — validation admin Michevox ou délai auto (client n'a pas confirmé).
 */
export async function releaseEscrow(input: {
  orderId: string;
  confirmedBy: "admin" | "system_auto";
  releasedByUserId?: string;
  releaseReason: "admin" | "auto_timeout";
}) {
  return prisma.$transaction(async (tx) => {
    const order = await tx.shopOrder.findUnique({
      where: { id: input.orderId },
      include: { escrow: true },
    });
    if (!order?.escrow) throw new Error("Escrow introuvable");
    if (order.escrow.status === "released") {
      return { escrow: order.escrow, duplicate: true };
    }
    if (order.escrow.status !== "held") {
      throw new Error(`Escrow non libérable (statut ${order.escrow.status})`);
    }

    const { sellerAmount, platformFee, totalAmount: total } = order.escrow;

    const sellerWallet = await getOrCreateShopWallet(tx, order.shopId, order.currency);
    const platformWallet = await getOrCreatePlatformWallet(tx, order.currency);

    await debitEscrowBucket(tx, sellerWallet.id, sellerAmount);
    await creditBucket(tx, sellerWallet.id, "available", sellerAmount);

    if (platformFee > 0) {
      await debitEscrowBucket(tx, platformWallet.id, platformFee);
      await creditBucket(tx, platformWallet.id, "available", platformFee);
    }

    const releaseLines = [
      {
        walletId: sellerWallet.id,
        entryType: "debit" as const,
        balanceBucket: ESCROW_BUCKET,
        amount: sellerAmount,
      },
      {
        walletId: sellerWallet.id,
        entryType: "credit" as const,
        balanceBucket: "available" as const,
        amount: sellerAmount,
      },
    ];
    if (platformFee > 0) {
      releaseLines.push(
        {
          walletId: platformWallet.id,
          entryType: "debit",
          balanceBucket: ESCROW_BUCKET,
          amount: platformFee,
        },
        {
          walletId: platformWallet.id,
          entryType: "credit",
          balanceBucket: "available",
          amount: platformFee,
        }
      );
    }

    await createLedgerTransaction(tx, {
      type: TX_TYPES.ESCROW_RELEASE,
      amount: total,
      currency: order.currency,
      description: `Libération escrow commande ${order.id} (${input.releaseReason})`,
      orderId: order.id,
      shopId: order.shopId,
      idempotencyKey: `escrow-release-${order.id}-${input.releaseReason}`,
      lines: releaseLines,
    });

    const now = new Date();
    const escrow = await tx.orderEscrow.update({
      where: { id: order.escrow.id },
      data: {
        status: "released",
        releasedAt: now,
        deliveryConfirmedAt: order.deliveryConfirmedAt ?? now,
        deliveryConfirmedBy:
          order.deliveryConfirmedBy ??
          (input.confirmedBy === "system_auto" ? "system_auto" : "admin"),
        releasedBy: input.releasedByUserId ?? input.confirmedBy,
      },
    });

    await tx.shopOrder.update({
      where: { id: order.id },
      data: {
        escrowStatus: ESCROW_STATUS.RELEASED,
        escrowReleasedAt: now,
        escrowReleaseReason: input.releaseReason,
        adminEscrowApprovedAt: input.releaseReason === "admin" ? now : order.adminEscrowApprovedAt,
        adminEscrowApprovedBy:
          input.releaseReason === "admin"
            ? (input.releasedByUserId ?? "admin")
            : order.adminEscrowApprovedBy,
        status: "delivered",
        ...(input.releaseReason === "auto_timeout" && !order.deliveryConfirmedAt
          ? {
              deliveryConfirmedAt: now,
              deliveryConfirmedBy: "system_auto",
            }
          : {}),
      },
    });

    await logFinancialAudit({
      action: "escrow_release",
      entityType: "order",
      entityId: order.id,
      userId: input.releasedByUserId,
      metadata: {
        confirmedBy: input.confirmedBy,
        releaseReason: input.releaseReason,
        sellerAmount,
        platformFee,
      },
    });

    return { escrow, duplicate: false };
  });
}

/** Libère les escrows dont le délai client est expiré (sans confirmation). */
export async function processAutoEscrowReleases() {
  const now = new Date();
  const orders = await prisma.shopOrder.findMany({
    where: {
      escrowStatus: ESCROW_STATUS.HELD,
      escrowAutoReleaseAt: { lte: now },
      paymentStatus: "paid",
    },
    select: { id: true },
    take: 100,
  });

  const results: { orderId: string; ok: boolean; error?: string }[] = [];

  for (const { id } of orders) {
    try {
      await releaseEscrow({
        orderId: id,
        confirmedBy: "system_auto",
        releaseReason: "auto_timeout",
      });
      results.push({ orderId: id, ok: true });
    } catch (err) {
      results.push({
        orderId: id,
        ok: false,
        error: err instanceof Error ? err.message : "Erreur",
      });
    }
  }

  return { processed: results.length, results };
}
