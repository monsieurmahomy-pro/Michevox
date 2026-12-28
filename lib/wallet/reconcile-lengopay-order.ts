import { prisma } from "@/lib/prisma";
import {
  extractLengoPayPayId,
  fetchLengoPayTransactionStatus,
  resolvePaymentStatusFromLengoPayApi,
  resolvePaymentStatusFromLengoPayPayload,
} from "@/lib/lengopay";
import { holdEscrowFromPayment } from "@/lib/wallet/escrow-service";
import { ESCROW_STATUS } from "@/lib/wallet/constants";
import { logFinancialAudit } from "@/lib/wallet/audit";

export type ReconcileOrderResult =
  | { ok: true; status: "already_held" | "held"; duplicate?: boolean }
  | {
      ok: false;
      error: string;
      paymentStatus?: string;
      details?: unknown;
    };

async function findOrderByPayId(payId: string) {
  return prisma.shopOrder.findFirst({
    where: {
      OR: [{ paymentReference: payId }, { id: payId }],
    },
    include: { shop: { select: { lengoPayMerchantId: true } } },
  });
}

/**
 * Vérifie le statut chez LengoPay puis place l'escrow si payé.
 * Utilisé au retour client (return_url) quand le webhook n'a pas pu joindre le serveur.
 */
export async function reconcileShopOrderPayment(
  orderId: string
): Promise<ReconcileOrderResult> {
  const order = await prisma.shopOrder.findUnique({
    where: { id: orderId },
    include: { shop: { select: { lengoPayMerchantId: true } } },
  });

  if (!order) {
    return { ok: false, error: "Commande introuvable" };
  }

  if (order.escrowStatus === ESCROW_STATUS.HELD) {
    return { ok: true, status: "already_held" };
  }

  const payRef = order.paymentReference?.trim();
  if (!payRef) {
    return { ok: false, error: "Référence de paiement absente sur la commande" };
  }

  const merchantId = order.shop?.lengoPayMerchantId ?? undefined;
  const apiPayload = await fetchLengoPayTransactionStatus(payRef, merchantId);
  const paymentStatus = resolvePaymentStatusFromLengoPayApi(apiPayload);

  if (paymentStatus !== "paid") {
    await logFinancialAudit({
      action: "reconcile_not_paid",
      entityType: "order",
      entityId: order.id,
      metadata: { payRef, paymentStatus, apiPayload },
    });
    return {
      ok: false,
      error: "Paiement non confirmé par LengoPay",
      paymentStatus,
      details: apiPayload,
    };
  }

  const apiPayId = extractLengoPayPayId(apiPayload);
  const paymentReference = apiPayId ?? payRef;

  if (apiPayId && apiPayId !== order.paymentReference) {
    await prisma.shopOrder.update({
      where: { id: order.id },
      data: { paymentReference: apiPayId },
    });
  }

  try {
    const result = await holdEscrowFromPayment({
      orderId: order.id,
      paymentReference,
      idempotencyKey: `lengopay-${paymentReference}`,
    });
    if (order.customerUserId) {
      const { earnLoyaltyPoints } = await import("@/lib/commerce/loyalty");
      void earnLoyaltyPoints({
        shopId: order.shopId,
        customerUserId: order.customerUserId,
        amount: order.totalAmount,
      });
    }
    if (!result.duplicate) {
      const { notifyPaidShopOrder } = await import("@/lib/order-notify");
      void notifyPaidShopOrder(order.id);
    }
    return {
      ok: true,
      status: "held",
      duplicate: Boolean(result.duplicate),
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Erreur escrow";
    await logFinancialAudit({
      action: "reconcile_escrow_failed",
      entityType: "order",
      entityId: order.id,
      metadata: { error: message, paymentReference },
    });
    return { ok: false, error: message };
  }
}

/**
 * Traite un callback LengoPay (webhook) pour une commande boutique.
 */
export async function processLengoPayShopOrderCallback(input: {
  payId: string;
  payload: Record<string, unknown>;
}): Promise<
  | { ok: true; status: "held" | "failed" | "ignored" | "already_held"; duplicate?: boolean }
  | { ok: false; error: string; httpStatus: number }
> {
  const order = await findOrderByPayId(input.payId);
  if (!order) {
    return { ok: false, error: "Commande introuvable", httpStatus: 404 };
  }

  const merchantId = order.shop?.lengoPayMerchantId ?? undefined;
  let paymentStatus = resolvePaymentStatusFromLengoPayPayload(input.payload);

  if (paymentStatus === "pending") {
    const apiPayload = await fetchLengoPayTransactionStatus(input.payId, merchantId);
    paymentStatus = resolvePaymentStatusFromLengoPayApi(apiPayload);
  }

  if (paymentStatus === "paid") {
    if (order.escrowStatus === ESCROW_STATUS.HELD) {
      return { ok: true, status: "already_held" };
    }

    if (input.payId !== order.paymentReference) {
      await prisma.shopOrder.update({
        where: { id: order.id },
        data: { paymentReference: input.payId },
      });
    }

    try {
      const result = await holdEscrowFromPayment({
        orderId: order.id,
        paymentReference: input.payId,
        idempotencyKey: `lengopay-${input.payId}`,
      });
      await prisma.shopOrder.update({
        where: { id: order.id },
        data: {
          paidAt: new Date(),
          paymentProvider: "lengopay",
          paymentReference: input.payId,
        },
      });
      if (order.customerUserId) {
        const { earnLoyaltyPoints } = await import("@/lib/commerce/loyalty");
        void earnLoyaltyPoints({
          shopId: order.shopId,
          customerUserId: order.customerUserId,
          amount: order.totalAmount,
        });
      }
      if (!result.duplicate) {
        const { notifyPaidShopOrder } = await import("@/lib/order-notify");
        void notifyPaidShopOrder(order.id);
      }
      return { ok: true, status: "held", duplicate: Boolean(result.duplicate) };
    } catch (err) {
      const message = err instanceof Error ? err.message : "Erreur escrow";
      await logFinancialAudit({
        action: "webhook_escrow_failed",
        entityType: "order",
        entityId: order.id,
        metadata: { error: message, payId: input.payId },
      });
      return { ok: false, error: message, httpStatus: 500 };
    }
  }

  if (paymentStatus === "failed") {
    await prisma.shopOrder.update({
      where: { id: order.id },
      data: {
        paymentStatus: "failed",
        paymentProvider: "lengopay",
        paymentReference: input.payId,
      },
    });
    return { ok: true, status: "failed" };
  }

  return { ok: true, status: "ignored" };
}
