import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUserFromCookie } from "@/lib/current-user";
import { getAccountOwnerId } from "@/lib/account";
import { assertCanApplyTemplate } from "@/lib/storefront/template-access";
import {
  getTemplateById,
  isAllowedTemplateId,
  normalizeStorefrontTemplateId,
} from "@/lib/storefront/templates";
import { stringifyThemeConfig } from "@/lib/storefront/theme";

const schema = z.object({
  shopId: z.string().min(1),
  storefrontTemplateId: z.string().optional(),
  themeColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
  themeFont: z.string().max(80).optional(),
  headerLayout: z.enum(["default", "centered", "minimal"]).optional(),
  footerText: z.string().max(500).nullable().optional(),
  themeConfig: z
    .object({
      cardRadius: z.enum(["sm", "md", "lg", "xl"]).optional(),
      heroStyle: z.enum(["banner", "split", "minimal"]).optional(),
      showTrustBadges: z.boolean().optional(),
    })
    .optional(),
  applyTemplateDefaults: z.boolean().optional(),
});

export async function PATCH(request: Request) {
  const user = await getCurrentUserFromCookie();
  if (!user) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Données invalides" },
        { status: 400 }
      );
    }

    const ownerId = await getAccountOwnerId(user.userId);
    const shop = await prisma.shop.findFirst({
      where: { id: parsed.data.shopId, userId: ownerId },
    });
    if (!shop) {
      return NextResponse.json({ error: "Boutique introuvable" }, { status: 404 });
    }

    const data: Record<string, unknown> = {};

    if (parsed.data.storefrontTemplateId) {
      if (!isAllowedTemplateId(parsed.data.storefrontTemplateId)) {
        return NextResponse.json({ error: "Modèle introuvable" }, { status: 404 });
      }
      const templateId = normalizeStorefrontTemplateId(parsed.data.storefrontTemplateId);
      const access = await assertCanApplyTemplate(shop.id, templateId);
      if (!access.ok) {
        return NextResponse.json({ error: access.error }, { status: 403 });
      }
      data.storefrontTemplateId = templateId;

      if (parsed.data.applyTemplateDefaults) {
        const tpl = getTemplateById(templateId);
        if (tpl) {
          data.themeColor = tpl.defaultTheme.themeColor;
          data.themeFont = tpl.defaultTheme.themeFont;
          data.headerLayout = tpl.defaultTheme.headerLayout;
        }
      }
    }

    if (parsed.data.themeColor) data.themeColor = parsed.data.themeColor;
    if (parsed.data.themeFont) data.themeFont = parsed.data.themeFont;
    if (parsed.data.headerLayout) data.headerLayout = parsed.data.headerLayout;
    if (parsed.data.footerText !== undefined) data.footerText = parsed.data.footerText;
    if (parsed.data.themeConfig !== undefined) {
      data.themeConfig = stringifyThemeConfig(parsed.data.themeConfig);
    }

    const updated = await prisma.shop.update({
      where: { id: shop.id },
      data,
    });

    return NextResponse.json({ shop: updated });
  } catch {
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
