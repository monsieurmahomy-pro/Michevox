import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUserFromCookie } from "@/lib/current-user";
import { getAccountOwnerId, isPermissionDenied, requirePermission } from "@/lib/account";
import { assertCanCreateShop } from "@/lib/subscription";
import { isReservedShopSlug } from "@/lib/shop-url";
import { optionalHttpsMediaUrl } from "@/lib/allowed-media";
import { redactShopSecrets } from "@/lib/shop/sanitize-shop";

const shopSchema = z.object({
  name: z.string().min(2, "Le nom de boutique est requis"),
  slug: z
    .string()
    .min(3, "Le slug doit contenir au moins 3 caractères")
    .regex(/^[a-z0-9-]+$/, "Slug: lettres minuscules, chiffres et tirets uniquement"),
  description: z.string().optional().or(z.literal("")),
  logoUrl: z
    .string()
    .optional()
    .or(z.literal(""))
    .refine(optionalHttpsMediaUrl, "Le logo doit provenir d'un upload Michevox"),
  bannerUrl: z
    .string()
    .optional()
    .or(z.literal(""))
    .refine(optionalHttpsMediaUrl, "La bannière doit provenir d'un upload Michevox"),
  whatsappPhone: z.string().optional().or(z.literal("")),
  whatsappPhoneNumberId: z.string().optional().or(z.literal("")),
  whatsappAccessToken: z.string().optional().or(z.literal("")),
  isPublished: z.boolean().optional(),
  currency: z.string().optional(),
  themeColor: z.string().optional(),
  businessCategory: z.string().max(32).nullable().optional(),
  aiAutopilot: z.boolean().optional(),
});

export async function GET(request: Request) {
  const currentUser = await getCurrentUserFromCookie();
  if (!currentUser) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  try {
    await requirePermission(currentUser.userId, "shop");
  } catch (error) {
    if (isPermissionDenied(error)) {
      return NextResponse.json({ error: "Permission boutique requise" }, { status: 403 });
    }
    throw error;
  }

  const ownerId = await getAccountOwnerId(currentUser.userId);

  const shops = await prisma.shop.findMany({
    where: { userId: ownerId },
    include: {
      _count: { select: { products: true, orders: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ shops: shops.map(redactShopSecrets) });
}

export async function POST(request: Request) {
  const currentUser = await getCurrentUserFromCookie();
  if (!currentUser) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  try {
    await requirePermission(currentUser.userId, "shop");
  } catch (error) {
    if (isPermissionDenied(error)) {
      return NextResponse.json({ error: "Permission boutique requise" }, { status: 403 });
    }
    throw error;
  }

  try {
    const body = await request.json();
    const { id, ...rest } = body;
    const parsed = shopSchema.safeParse(rest);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Données invalides" },
        { status: 400 }
      );
    }

    const slug = parsed.data.slug.trim().toLowerCase();
    if (isReservedShopSlug(slug)) {
      return NextResponse.json(
        { error: "Cette adresse est réservée. Choisissez un autre slug." },
        { status: 400 }
      );
    }
    const existingBySlug = await prisma.shop.findUnique({ where: { slug } });
    if (existingBySlug && existingBySlug.id !== id) {
      return NextResponse.json({ error: "Ce slug est déjà pris" }, { status: 409 });
    }

    const token = parsed.data.whatsappAccessToken?.trim() || "";
    const data: {
      name: string;
      slug: string;
      description: string | null;
      logoUrl: string | null;
      bannerUrl: string | null;
      whatsappPhone: string | null;
      whatsappPhoneNumberId: string | null;
      whatsappAccessToken?: string | null;
      isPublished: boolean;
      currency: string;
      themeColor: string;
      businessCategory?: string | null;
      aiAutopilot?: boolean;
    } = {
      name: parsed.data.name.trim(),
      slug,
      description: parsed.data.description?.trim() || null,
      logoUrl: parsed.data.logoUrl?.trim() || null,
      bannerUrl: parsed.data.bannerUrl?.trim() || null,
      whatsappPhone: parsed.data.whatsappPhone?.trim() || null,
      whatsappPhoneNumberId: parsed.data.whatsappPhoneNumberId?.trim() || null,
      isPublished: parsed.data.isPublished ?? false,
      currency: parsed.data.currency ?? "XOF",
      themeColor: parsed.data.themeColor ?? "#25D366",
    };
    if (parsed.data.businessCategory !== undefined) {
      data.businessCategory = parsed.data.businessCategory?.trim() || null;
    }
    if (parsed.data.aiAutopilot !== undefined) {
      data.aiAutopilot = parsed.data.aiAutopilot;
    }
    if (token) {
      data.whatsappAccessToken = token;
    }

    const ownerId = await getAccountOwnerId(currentUser.userId);

    let shop;
    if (id) {
      const existing = await prisma.shop.findFirst({
        where: { id, userId: ownerId },
      });
      if (!existing) {
        return NextResponse.json({ error: "Boutique introuvable" }, { status: 404 });
      }
      shop = await prisma.shop.update({ where: { id }, data });
    } else {
      try {
        await assertCanCreateShop(ownerId);
      } catch (err) {
        return NextResponse.json(
          { error: err instanceof Error ? err.message : "Limite atteinte" },
          { status: 403 }
        );
      }
      shop = await prisma.shop.create({
        data: { ...data, userId: ownerId },
      });
      const { getOrCreateShopWallet } = await import("@/lib/wallet/wallet-service");
      await prisma.$transaction(async (tx) => {
        await getOrCreateShopWallet(tx, shop!.id, shop!.currency);
      });
      await prisma.shopCoupon.create({
        data: {
          shopId: shop.id,
          code: "BIENVENUE10",
          discountType: "percentage",
          discountValue: 10,
          firstOrderOnly: true,
          isActive: true,
        },
      }).catch(() => undefined);
    }

    return NextResponse.json({ shop: redactShopSecrets(shop) });
  } catch {
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
