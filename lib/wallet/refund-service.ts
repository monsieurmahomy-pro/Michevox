import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";
import { ESCROW_STATUS, TX_TYPES, roundMoney } from "@/lib/wallet/constants";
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

export async function createRefundRequest(input: {
  orderId: string;
  customerUserId: string;
  reason: string;
}) {
  const order = await prisma.shopOrder.findUnique({
    where: { id: input.orderId },
    include: { shop: { select: { name: true } } },
  });
  if (!order) throw new Error("Commande introuvable");
  if (order.customerUserId !== input.customerUserId) {
    throw new Error("Accès refusé");
  }
  if (!["paid", "free"].includes(order.paymentStatus)) {
    throw new Error("Remboursement impossible pour cette commande");
  }
  if (order.escrowStatus === ESCROW_STATUS.REFUNDED) {
    throw new Error("Commande déjà remboursée");
  }

  const existing = await prisma.refundRequest.findFirst({
    where: {
      orderId: order.id,
      status: { in: ["pending", "approved"] },
    },
  });
  if (existing) throw new Error("Une demande de remboursement est déjà en cours");

  const refund = await prisma.refundRequest.create({
    data: {
      orderId: order.id,
      shopId: order.shopId,
      customerUserId: input.customerUserId,
      reason: input.reason.trim(),
      amount: order.totalAmount,
      currency: order.currency,
    },
  });

  void notifyPlatformAdmins({
    type: "system",
    title: `Demande de remboursement — ${order.shop.name}`,
    body: `${order.customerName} : ${input.reason.slice(0, 120)}`,
    href: "/kp-admin/refunds",
    metadata: { refundId: refund.id, orderId: order.id },
  });

  return refund;
}

export async function processRefundRequest(input: {
  refundId: string;
  action: "approve" | "reject" | "complete";
  adminUserId: string;
  adminNotes?: string;
}) {
  return prisma.$transaction(async (tx) => {
    const refund = await tx.refundRequest.findUnique({
      where: { id: input.refundId },
      include: {
        order: { include: { escrow: true } },
        shop: { select: { name: true } },
      },
    });
    if (!refund) throw new Error("Demande introuvable");

    if (input.action === "reject") {
      if (refund.status !== "pending") throw new Error("Demande déjà traitée");
      return tx.refundRequest.update({
        where: { id: refund.id },
        data: {
          status: "rejected",
          adminNotes: input.adminNotes?.trim() || null,
          processedBy: input.adminUserId,
          processedAt: new Date(),
        },
      });
    }

    if (input.action === "approve") {
      if (refund.status !== "pending") throw new Error("Demande déjà traitée");
      const order = refund.order;
      if (order.escrowStatus === ESCROW_STATUS.HELD && order.escrow) {
        const sellerWallet = await getOrCreateShopWallet(tx, order.shopId, order.currency);
        const platformWallet = await getOrCreatePlatformWallet(tx, order.currency);
        const clearingWallet = await getOrCreateClearingWallet(tx, order.currency);
        const { sellerAmount, platformFee, totalAmount: total } = order.escrow;

        const lines = [];
        if (sellerAmount > 0) {
          await debitBucket(tx, sellerWallet.id, "locked", roundMoney(sellerAmount));
          lines.push({
            walletId: sellerWallet.id,
            entryType: "debit" as const,
            balanceBucket: "locked" as const,
            amount: roundMoney(sellerAmount),
          });
        }
        if (platformFee > 0) {
          await debitBucket(tx, platformWallet.id, "locked", roundMoney(platformFee));
          lines.push({
            walletId: platformWallet.id,
            entryType: "debit" as const,
            balanceBucket: "locked" as const,
            amount: roundMoney(platformFee),
          });
        }
        if (lines.length > 0) {
          await creditBucket(tx, clearingWallet.id, "available", roundMoney(total));
          lines.push({
            walletId: clearingWallet.id,
            entryType: "credit" as const,
            balanceBucket: "available" as const,
            amount: roundMoney(total),
          });

          await createLedgerTransaction(tx, {
            reference: `REFUND-${refund.id}`,
            idempotencyKey: `refund-${refund.id}`,
            type: TX_TYPES.REFUND,
            amount: roundMoney(total),
            currency: refund.currency,
            description: `Remboursement commande ${order.id}`,
            orderId: order.id,
            shopId: order.shopId,
            lines,
          });
        }

        await tx.orderEscrow.update({
          where: { id: order.escrow.id },
          data: { status: ESCROW_STATUS.REFUNDED, releasedAt: new Date() },
        });
      }

      await tx.shopOrder.update({
        where: { id: order.id },
        data: {
          escrowStatus: ESCROW_STATUS.REFUNDED,
          paymentStatus: "refunded",
          status: "cancelled",
        },
      });

      return tx.refundRequest.update({
        where: { id: refund.id },
        data: {
          status: "approved",
          adminNotes: input.adminNotes?.trim() || null,
          processedBy: input.adminUserId,
          processedAt: new Date(),
        },
      });
    }

    if (input.action === "complete") {
      if (refund.status !== "approved") {
        throw new Error("Approuvez la demande avant de la marquer comme payée");
      }
      return tx.refundRequest.update({
        where: { id: refund.id },
        data: {
          status: "completed",
          processedBy: input.adminUserId,
          processedAt: new Date(),
        },
      });
    }

    throw new Error("Action invalide");
  });
}

export async function listRefundRequests(filters?: { shopId?: string; status?: string }) {
  return prisma.refundRequest.findMany({
    where: {
      ...(filters?.shopId ? { shopId: filters.shopId } : {}),
      ...(filters?.status ? { status: filters.status } : {}),
    },
    orderBy: { createdAt: "desc" },
    take: 100,
    include: {
      order: {
        select: {
          id: true,
          customerName: true,
          customerPhone: true,
          totalAmount: true,
          escrowStatus: true,
        },
      },
      shop: { select: { id: true, name: true, slug: true } },
      customer: { select: { id: true, name: true, email: true, phone: true } },
    },
  });
}
