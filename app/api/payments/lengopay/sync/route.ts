import { NextResponse } from "next/server";
import { z } from "zod";
import { reconcileShopOrderPayment } from "@/lib/wallet/reconcile-lengopay-order";
import { verifyPaymentSyncToken } from "@/lib/payment-sync-token";

const bodySchema = z.object({
  orderId: z.string().min(1),
  token: z.string().min(1),
});

/**
 * Synchronise le paiement LengoPay → escrow wallet.
 * Appelé au retour client (?order=...&paid=1) si le webhook n'a pas atteint le serveur.
 */
export async function POST(request: Request) {
  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return NextResponse.json({ error: "JSON invalide" }, { status: 400 });
  }

  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "orderId et token requis" }, { status: 400 });
  }

  if (!verifyPaymentSyncToken(parsed.data.orderId, parsed.data.token)) {
    return NextResponse.json({ error: "Token de synchronisation invalide" }, { status: 401 });
  }

  const result = await reconcileShopOrderPayment(parsed.data.orderId);

  if (!result.ok) {
    return NextResponse.json(
      {
        error: result.error,
        paymentStatus: result.paymentStatus,
        details: result.details,
      },
      { status: result.paymentStatus === "pending" ? 202 : 400 }
    );
  }

  return NextResponse.json({
    success: true,
    status: result.status,
    duplicate: result.duplicate,
  });
}
