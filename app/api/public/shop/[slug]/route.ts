import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { toStorefrontShop } from "@/lib/storefront/shop-payload";

export async function GET(
  _request: Request,
  { params }: { params: { slug: string } }
) {
  const shop = await prisma.shop.findUnique({
    where: { slug: params.slug.toLowerCase() },
    include: {
      categories: {
        include: { children: { orderBy: { position: "asc" } } },
        orderBy: { position: "asc" },
      },
      products: {
        where: { isPublished: true },
        include: {
          images: { orderBy: { position: "asc" } },
          tags: { include: { tag: true } },
          category: { select: { id: true, name: true } },
          variants: {
            where: { isActive: true },
            orderBy: [{ size: "asc" }, { color: "asc" }],
          },
        },
        orderBy: [{ isFeatured: "desc" }, { createdAt: "desc" }],
      },
    },
  });

  if (!shop || !shop.isPublished || shop.isSuspended) {
    return NextResponse.json(
      { error: shop?.isSuspended ? "Boutique suspendue" : "Boutique introuvable" },
      { status: 404 }
    );
  }

  return NextResponse.json({ shop: toStorefrontShop(shop) });
}
