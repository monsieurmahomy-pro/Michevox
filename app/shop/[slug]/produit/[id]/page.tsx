import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { toStorefrontShop } from "@/lib/storefront/shop-payload";
import StorefrontProductDetail from "@/components/shop/storefront/StorefrontProductDetail";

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
