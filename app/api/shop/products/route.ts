import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUserFromCookie } from "@/lib/current-user";
import { isPermissionDenied, requirePermission } from "@/lib/account";
import { requireOwnedShop } from "@/lib/shop-access";
import { assertFeaturedProductAllowed } from "@/lib/shop/certification";
import { replaceProductVariants } from "@/lib/product-variants";

const variantSchema = z.object({
  size: z.string().max(24).optional(),
  color: z.string().max(24).optional(),
  sku: z.string().max(40).nullable().optional(),
  stock: z.number().int().min(0).nullable().optional(),
});

const productSchema = z.object({
  shopId: z.string().optional(),
  categoryId: z.string().nullable().optional(),
  tagIds: z.array(z.string()).optional(),
  title: z.string().min(2, "Désignation requise"),
  price: z.number().nullable().optional(),
  promoPrice: z.number().nullable().optional(),
  description: z.string().optional().or(z.literal("")),
  featuredImageUrl: z.string().optional().or(z.literal("")),
  status: z.enum(["sale", "free", "out_of_stock"]),
  allowNegotiation: z.boolean().optional(),
  isPublished: z.boolean().optional(),
  isFeatured: z.boolean().optional(),
  stock: z.number().nullable().optional(),
  sku: z.string().nullable().optional(),
  galleryImages: z.array(z.string()).optional(),
  promoEndsAt: z.string().nullable().optional(),
  variants: z.array(variantSchema).max(80).optional(),
});

const productInclude = {
  images: { orderBy: { position: "asc" as const } },
  tags: { include: { tag: true } },
  variants: { orderBy: [{ size: "asc" as const }, { color: "asc" as const }] },
};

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

  const shopId = new URL(request.url).searchParams.get("shopId");
  const { searchParams } = new URL(request.url);
  const page = Math.max(Number(searchParams.get("page") ?? 1) || 1, 1);
  const limit = Math.min(Math.max(Number(searchParams.get("limit") ?? 100) || 100, 1), 200);
  const skip = (page - 1) * limit;
  if (!shopId) {
    return NextResponse.json({ error: "Paramètre shopId requis" }, { status: 400 });
  }

  try {
    await requireOwnedShop(currentUser.userId, shopId);
  } catch {
    return NextResponse.json({ error: "Boutique introuvable" }, { status: 404 });
  }

  const [products, total] = await Promise.all([
    prisma.shopProduct.findMany({
      where: { shopId },
      skip,
      take: limit,
      include: productInclude,
      orderBy: { createdAt: "desc" },
    }),
    prisma.shopProduct.count({ where: { shopId } }),
  ]);

  return NextResponse.json({
    products,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  });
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
    const parsed = productSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Données invalides" },
        { status: 400 }
      );
    }

    const shopId = parsed.data.shopId;
    if (!shopId) {
      return NextResponse.json({ error: "shopId requis" }, { status: 400 });
    }
    let shop;
    try {
      shop = await requireOwnedShop(currentUser.userId, shopId);
    } catch {
      return NextResponse.json({ error: "Boutique introuvable" }, { status: 404 });
    }

    if (parsed.data.status === "sale" && (parsed.data.price ?? null) === null) {
      return NextResponse.json(
        { error: "Le prix est obligatoire pour un produit en vente" },
        { status: 400 }
      );
    }

    try {
      await assertFeaturedProductAllowed({
        shopId: shop.id,
        wantFeatured: parsed.data.isFeatured ?? false,
      });
    } catch (error) {
      return NextResponse.json(
        { error: error instanceof Error ? error.message : "Limite vedette atteinte" },
        { status: 400 }
      );
    }

    const product = await prisma.shopProduct.create({
      data: {
        shopId: shop.id,
        categoryId: parsed.data.categoryId ?? null,
        title: parsed.data.title.trim(),
        price: parsed.data.status === "free" ? null : parsed.data.price ?? null,
        promoPrice: parsed.data.status === "free" ? null : parsed.data.promoPrice ?? null,
        description: parsed.data.description?.trim() || null,
        featuredImageUrl: parsed.data.featuredImageUrl?.trim() || null,
        status: parsed.data.status,
        allowNegotiation: parsed.data.allowNegotiation ?? false,
        isPublished: parsed.data.isPublished ?? true,
        isFeatured: parsed.data.isFeatured ?? false,
        stock: parsed.data.stock ?? null,
        sku: parsed.data.sku ?? null,
        promoEndsAt: parsed.data.promoEndsAt ? new Date(parsed.data.promoEndsAt) : null,
        images: {
          create:
            parsed.data.galleryImages?.map((url, index) => ({
              imageUrl: url,
              position: index,
            })) ?? [],
        },
      },
      include: { images: { orderBy: { position: "asc" } } },
    });

    if (parsed.data.variants) {
      await replaceProductVariants(product.id, parsed.data.variants);
    }

    if (parsed.data.tagIds?.length) {
      await prisma.shopProductTag.createMany({
        data: parsed.data.tagIds.map((tagId) => ({
          productId: product.id,
          tagId,
        })),
      });
    }

    const full = await prisma.shopProduct.findUnique({
      where: { id: product.id },
      include: productInclude,
    });

    return NextResponse.json({ product: full ?? product }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
