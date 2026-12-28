import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { toStorefrontShop } from "@/lib/storefront/shop-payload";
import StorefrontProductDetail from "@/components/shop/storefront/StorefrontProductDetail";
import { shopPublicUrl } from "@/lib/shop-url";

export async function generateMetadata({
  params,
}: {
  params: { slug: string; id: string };
}): Promise<Metadata> {
  return {
    alternates: { canonical: shopPublicUrl(params.slug, `/produit/${params.id}`) },
  };
}

export default async function ShopProductPage({
  params,
}: {
  params: { slug: string; id: string };
}) {
  const shop = await prisma.shop.findUnique({
    where: { slug: params.slug.toLowerCase() },
    include: {
      categories: {
        include: { children: { orderBy: { position: "asc" as const } } },
        orderBy: { position: "asc" as const },
      },
      products: {
        where: { isPublished: true },
        include: {
          images: { orderBy: { position: "asc" as const } },
          tags: { include: { tag: true } },
          category: { select: { id: true, name: true } },
          variants: {
            where: { isActive: true },
            orderBy: [{ size: "asc" as const }, { color: "asc" as const }],
          },
        },
        orderBy: [{ isFeatured: "desc" as const }, { createdAt: "desc" as const }],
      },
    },
  });

  if (!shop || !shop.isPublished || shop.isSuspended) notFound();
  const product = shop.products.find((p) => p.id === params.id);
  if (!product) notFound();

  return <StorefrontProductDetail shop={toStorefrontShop(shop)} productId={params.id} />;
}
