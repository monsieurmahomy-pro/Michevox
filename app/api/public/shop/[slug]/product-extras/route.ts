import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { oftenBoughtProductIds } from "@/lib/commerce/often-bought";
import { toStorefrontShop } from "@/lib/storefront/shop-payload";

export async function GET(
  request: Request,
  { params }: { params: { slug: string } }
) {
  const productId = new URL(request.url).searchParams.get("productId");
  if (!productId) {
    return NextResponse.json({ error: "productId requis" }, { status: 400 });
  }

  const shop = await prisma.shop.findUnique({
    where: { slug: params.slug.toLowerCase() },
    select: { id: true, isPublished: true, isSuspended: true },
  });
  if (!shop || !shop.isPublished || shop.isSuspended) {
    return NextResponse.json({ error: "Boutique introuvable" }, { status: 404 });
  }

  const [reviews, companionIds] = await Promise.all([
    prisma.shopProductReview.findMany({
      where: { shopId: shop.id, productId, isPublished: true },
      orderBy: { createdAt: "desc" },
      take: 20,
      include: { customer: { select: { name: true } } },
    }),
    oftenBoughtProductIds(shop.id, productId, 4),
  ]);

  const companions =
    companionIds.length === 0
      ? []
      : await prisma.shopProduct.findMany({
          where: { id: { in: companionIds }, shopId: shop.id, isPublished: true },
          include: {
            images: { orderBy: { position: "asc" } },
            tags: { include: { tag: true } },
            category: { select: { id: true, name: true } },
            variants: { where: { isActive: true } },
          },
        });

  const avg =
    reviews.length === 0
      ? 0
      : reviews.reduce((s, r) => s + r.rating, 0) / reviews.length;

  const dummyShop = {
    id: shop.id,
    name: "",
    slug: params.slug,
    description: null,
    logoUrl: null,
    bannerUrl: null,
    whatsappPhone: null,
    currency: "XOF",
    themeColor: "#25D366",
    themeFont: "Inter",
    headerLayout: "default",
    footerText: null,
    storefrontTemplateId: "classic",
    themeConfig: null,
    categories: [],
    products: companions,
  };

  return NextResponse.json({
    ratingAvg: Math.round(avg * 10) / 10,
    reviewCount: reviews.length,
    reviews: reviews.map((r) => ({
      id: r.id,
      rating: r.rating,
      body: r.body,
      imageUrl: r.imageUrl,
      author: r.customer.name,
      createdAt: r.createdAt.toISOString(),
    })),
    oftenBought: toStorefrontShop(dummyShop).products,
  });
}
