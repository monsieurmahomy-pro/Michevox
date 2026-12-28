import { Suspense } from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import PublicShopView from "@/components/shop/PublicShopView";
import { prisma } from "@/lib/prisma";
import { verifyShopPreviewToken } from "@/lib/storefront/preview-token";
import { toStorefrontShop } from "@/lib/storefront/shop-payload";
import { normalizeStorefrontTemplateId, isAllowedTemplateId } from "@/lib/storefront/templates";
import { shopPublicUrl } from "@/lib/shop-url";

const shopInclude = {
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
};

export async function generateMetadata({
  params,
}: {
  params: { slug: string };
}): Promise<Metadata> {
  return {
    alternates: { canonical: shopPublicUrl(params.slug) },
  };
}

export default async function PublicShopPage({
  params,
  searchParams,
}: {
  params: { slug: string };
  searchParams: { preview?: string; draft_template?: string };
}) {
  const shop = await prisma.shop.findUnique({
    where: { slug: params.slug.toLowerCase() },
    include: shopInclude,
  });

  if (!shop) notFound();

  let previewBanner = false;
  if (searchParams.preview) {
    const verified = await verifyShopPreviewToken(searchParams.preview);
    if (!verified || verified.shopId !== shop.id) notFound();
    previewBanner = true;
  } else if (!shop.isPublished || shop.isSuspended) {
    notFound();
  }

  const storefront = toStorefrontShop(shop);
  storefront.storefrontTemplateId = normalizeStorefrontTemplateId(shop.storefrontTemplateId);
  if (previewBanner && searchParams.draft_template) {
    storefront.storefrontTemplateId = isAllowedTemplateId(searchParams.draft_template)
      ? searchParams.draft_template
      : "classic";
  }

  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center">Chargement…</div>
      }
    >
      <PublicShopView shop={storefront} previewBanner={previewBanner} />
    </Suspense>
  );
}
