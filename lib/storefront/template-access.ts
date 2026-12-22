import { prisma } from "@/lib/prisma";
import {
  getTemplateById,
  isPaidTemplate,
  normalizeStorefrontTemplateId,
} from "@/lib/storefront/templates";

export async function getOwnedTemplateIds(shopId: string): Promise<string[]> {
  const purchases = await prisma.shopTemplatePurchase.findMany({
    where: { shopId, paymentStatus: "paid" },
    select: { templateId: true },
  });
  const paid = purchases
    .map((p) => normalizeStorefrontTemplateId(p.templateId))
    .filter((id) => id !== "classic");
  return ["classic", ...paid];
}

export async function assertCanApplyTemplate(
  shopId: string,
  templateId: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  const normalizedId = normalizeStorefrontTemplateId(templateId);
  const template = getTemplateById(normalizedId);
  if (!template) {
    return { ok: false, error: "Modèle introuvable" };
  }
  if (template.isFree) return { ok: true };

  const purchase = await prisma.shopTemplatePurchase.findUnique({
    where: { shopId_templateId: { shopId, templateId: normalizedId } },
  });
  if (purchase?.paymentStatus === "paid") return { ok: true };

  return {
    ok: false,
    error: `Le modèle « ${template.name} » doit être acheté via LengoPay (${template.priceGnf.toLocaleString("fr-FR")} GNF).`,
  };
}

export async function userOwnsTemplate(
  shopId: string,
  templateId: string
): Promise<boolean> {
  if (!isPaidTemplate(templateId)) return true;
  const purchase = await prisma.shopTemplatePurchase.findUnique({
    where: { shopId_templateId: { shopId, templateId } },
  });
  return purchase?.paymentStatus === "paid";
}
