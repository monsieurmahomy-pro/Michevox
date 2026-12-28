import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUserFromCookie } from "@/lib/current-user";
import { getAccountOwnerId } from "@/lib/account";
import { assertFeaturedProductAllowed } from "@/lib/shop/certification";
import { replaceProductVariants } from "@/lib/product-variants";

const variantSchema = z.object({
  size: z.string().max(24).optional(),
  color: z.string().max(24).optional(),
  sku: z.string().max(40).nullable().optional(),
  stock: z.number().int().min(0).nullable().optional(),
});

const productInclude = {
  images: { orderBy: { position: "asc" as const } },
  tags: { include: { tag: true } },
  variants: { orderBy: [{ size: "asc" as const }, { color: "asc" as const }] },
};

const updateProductSchema = z.object({
  title: z.string().min(2).optional(),
  price: z.number().nullable().optional(),
  promoPrice: z.number().nullable().optional(),
  description: z.string().optional().or(z.literal("")),
  featuredImageUrl: z.string().optional().or(z.literal("")),
  status: z.enum(["sale", "free", "out_of_stock"]).optional(),
  allowNegotiation: z.boolean().optional(),
  isPublished: z.boolean().optional(),
  isFeatured: z.boolean().optional(),
  stock: z.number().nullable().optional(),
  sku: z.string().nullable().optional(),
  galleryImages: z.array(z.string()).optional(),
  categoryId: z.string().nullable().optional(),
  tagIds: z.array(z.string()).optional(),
  promoEndsAt: z.string().nullable().optional(),
  variants: z.array(variantSchema).max(80).optional(),
});

async function getOwnedProduct(userId: string, productId: string) {
  const ownerId = await getAccountOwnerId(userId);
  return prisma.shopProduct.findFirst({
    where: { id: productId, shop: { userId: ownerId } },
  });
}

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } }
) {
  const currentUser = await getCurrentUserFromCookie();
  if (!currentUser) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  const existing = await getOwnedProduct(currentUser.userId, params.id);
  if (!existing) {
    return NextResponse.json({ error: "Produit introuvable" }, { status: 404 });
  }

  try {
    const body = await request.json();
    const parsed = updateProductSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Données invalides" }, { status: 400 });
    }

    if (parsed.data.isFeatured !== undefined) {
      try {
        await assertFeaturedProductAllowed({
          shopId: existing.shopId,
          wantFeatured: parsed.data.isFeatured,
          currentlyFeatured: existing.isFeatured,
          productId: existing.id,
        });
      } catch (error) {
        return NextResponse.json(
          { error: error instanceof Error ? error.message : "Limite vedette atteinte" },
          { status: 400 }
        );
      }
    }

    const status = parsed.data.status ?? existing.status;
    const price =
      status === "free" ? null : parsed.data.price !== undefined ? parsed.data.price : existing.price;
    const promoPrice =
      status === "free" ? null : parsed.data.promoPrice !== undefined ? parsed.data.promoPrice : existing.promoPrice;

    const data: Record<string, unknown> = {
      title: parsed.data.title?.trim(),
      price,
      promoPrice,
      status,
      allowNegotiation: parsed.data.allowNegotiation,
      isPublished: parsed.data.isPublished,
      isFeatured: parsed.data.isFeatured,
    };

    if (parsed.data.description !== undefined) {
      data.description = parsed.data.description.trim() || null;
    }
    if (parsed.data.featuredImageUrl !== undefined) {
      data.featuredImageUrl = parsed.data.featuredImageUrl.trim() || null;
    }
    if (parsed.data.stock !== undefined) data.stock = parsed.data.stock;
    if (parsed.data.sku !== undefined) data.sku = parsed.data.sku;
    if (parsed.data.categoryId !== undefined) data.categoryId = parsed.data.categoryId;
    if (parsed.data.promoEndsAt !== undefined) {
      data.promoEndsAt = parsed.data.promoEndsAt
        ? new Date(parsed.data.promoEndsAt)
        : null;
    }
    const nextPromo =
      parsed.data.promoPrice !== undefined ? parsed.data.promoPrice : existing.promoPrice;
    const promoLive =
      nextPromo != null && price != null && nextPromo < price;
    if (!promoLive) {
      data.promoAnnouncedAt = null;
    } else if (existing.promoPrice !== nextPromo) {
      data.promoAnnouncedAt = null;
    }

    Object.keys(data).forEach((key) => {
      if (data[key] === undefined) delete data[key];
    });

    const product = await prisma.shopProduct.update({
      where: { id: params.id },
      data,
      include: { images: { orderBy: { position: "asc" } } },
    });

    if (parsed.data.variants) {
      await replaceProductVariants(params.id, parsed.data.variants);
    }

    if (parsed.data.galleryImages) {
      await prisma.shopProductImage.deleteMany({ where: { productId: params.id } });
      await prisma.shopProductImage.createMany({
        data: parsed.data.galleryImages.map((imageUrl, index) => ({
          productId: params.id,
          imageUrl,
          position: index,
        })),
      });
    }

    if (parsed.data.tagIds) {
      await prisma.shopProductTag.deleteMany({ where: { productId: params.id } });
      if (parsed.data.tagIds.length > 0) {
        await prisma.shopProductTag.createMany({
          data: parsed.data.tagIds.map((tagId) => ({
            productId: params.id,
            tagId,
          })),
        });
      }
    }

    const refreshed = await prisma.shopProduct.findUnique({
      where: { id: params.id },
      include: productInclude,
    });

    return NextResponse.json({ product: refreshed ?? product });
  } catch {
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: { id: string } }
) {
  const currentUser = await getCurrentUserFromCookie();
  if (!currentUser) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  const existing = await getOwnedProduct(currentUser.userId, params.id);
  if (!existing) {
    return NextResponse.json({ error: "Produit introuvable" }, { status: 404 });
  }

  await prisma.shopProduct.delete({ where: { id: params.id } });
  return NextResponse.json({ success: true });
}
