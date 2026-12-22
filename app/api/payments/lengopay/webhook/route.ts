import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  extractLengoPayPayId,
  normalizeLengoPayStatus,
  resolvePaymentStatusFromLengoPayPayload,
} from "@/lib/lengopay";
import { processLengoPayShopOrderCallback } from "@/lib/wallet/reconcile-lengopay-order";
import { activateShopCertification } from "@/lib/shop/certification";
import crypto from "crypto";

function verifyLengoPaySignature(rawBody: string, signature: string | null): boolean {
  const secret = process.env.LENGOPAY_WEBHOOK_SECRET?.trim();
  const requireSignature =
    process.env.NODE_ENV === "production" ||
    process.env.LENGOPAY_WEBHOOK_REQUIRE_SIGNATURE === "true";

  if (!secret) {
    return !requireSignature;
  }

  if (!signature) {
    if (requireSignature) return false;
    console.warn(
      "[lengopay webhook] Secret configuré mais en-tête de signature absent — traitement autorisé"
    );
    return true;
  }
  const expected = crypto.createHmac("sha256", secret).update(rawBody).digest("hex");
  try {
    return crypto.timingSafeEqual(
      Buffer.from(expected),
      Buffer.from(signature.replace(/^sha256=/i, ""))
    );
  } catch {
    return false;
  }
}

export async function POST(request: Request) {
  const rawBody = await request.text();
  const signature =
    request.headers.get("x-lengopay-signature") ??
    request.headers.get("x-hub-signature-256");

  if (!verifyLengoPaySignature(rawBody, signature)) {
    return NextResponse.json({ error: "Signature invalide" }, { status: 401 });
  }

  let payload: Record<string, unknown>;
  try {
    payload = JSON.parse(rawBody) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Payload invalide" }, { status: 400 });
  }

  const payId = extractLengoPayPayId(payload);
  if (!payId) {
    return NextResponse.json({ error: "pay_id manquant" }, { status: 400 });
  }

  const paymentStatus = resolvePaymentStatusFromLengoPayPayload(payload);
  const paymentReference = payId;

  const certIdFromRef = paymentReference.startsWith("cert-")
    ? paymentReference.slice(5)
    : null;

  const certification =
    (await prisma.shopCertification.findFirst({
      where: { paymentReference },
    })) ??
    (certIdFromRef
      ? await prisma.shopCertification.findUnique({ where: { id: certIdFromRef } })
      : null);

  if (certification) {
    const certStatus =
      paymentStatus === "paid"
        ? "paid"
        : paymentStatus === "failed"
          ? "failed"
          : normalizeLengoPayStatus(String(payload?.status ?? ""));

    if (certStatus === "paid" || paymentStatus === "paid") {
      const expiresAt = await activateShopCertification(
        certification.shopId,
        certification.durationMonths
      );
      await prisma.shopCertification.update({
        where: { id: certification.id },
        data: {
          paymentStatus: "paid",
          paidAt: new Date(),
          expiresAt,
          paymentReference,
        },
      });
    } else if (certStatus === "failed" || paymentStatus === "failed") {
      await prisma.shopCertification.update({
        where: { id: certification.id },
        data: { paymentStatus: "failed", paymentReference },
      });
    }
    return NextResponse.json({ success: true, type: "certification" });
  }

  const purchaseIdFromRef = paymentReference.startsWith("tpl-")
    ? paymentReference.slice(4)
    : null;

  const templatePurchase =
    (await prisma.shopTemplatePurchase.findFirst({
      where: { paymentReference },
    })) ??
    (purchaseIdFromRef
      ? await prisma.shopTemplatePurchase.findUnique({
          where: { id: purchaseIdFromRef },
        })
      : null);

  if (templatePurchase) {
    const tplStatus =
      paymentStatus === "paid"
        ? "paid"
        : paymentStatus === "failed"
          ? "failed"
          : normalizeLengoPayStatus(String(payload?.status ?? ""));

    if (tplStatus === "paid" || paymentStatus === "paid") {
      await prisma.shopTemplatePurchase.update({
        where: { id: templatePurchase.id },
        data: {
          paymentStatus: "paid",
          purchasedAt: new Date(),
          paymentReference,
        },
      });
      await prisma.shop.update({
        where: { id: templatePurchase.shopId },
        data: { storefrontTemplateId: templatePurchase.templateId },
      });
    } else if (tplStatus === "failed" || paymentStatus === "failed") {
      await prisma.shopTemplatePurchase.update({
        where: { id: templatePurchase.id },
        data: { paymentStatus: "failed", paymentReference },
      });
    }
    return NextResponse.json({ success: true, type: "template" });
  }

  const result = await processLengoPayShopOrderCallback({ payId, payload });

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.httpStatus });
  }

  return NextResponse.json({
    success: true,
    status: result.status,
    duplicate: result.duplicate,
  });
}
