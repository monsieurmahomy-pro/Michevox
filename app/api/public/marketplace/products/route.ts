import { NextResponse } from "next/server";
import { listMarketplaceProducts } from "@/lib/marketplace/queries";
import { isShopCurrentlyCertified } from "@/lib/shop/certification-constants";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const data = await listMarketplaceProducts({
    q: searchParams.get("q") ?? undefined,
    certifiedOnly: searchParams.get("certified") === "1",
    category: searchParams.get("category") ?? undefined,
    sort: searchParams.get("sort") ?? undefined,
    page: Number(searchParams.get("page") ?? 1) || 1,
    limit: Number(searchParams.get("limit") ?? 30) || 30,
  });

  const mapProduct = (p: (typeof data.products)[number]) => ({
    id: p.id,
    title: p.title,
    description: p.description,
    price: p.price,
    promoPrice: p.promoPrice,
    featuredImageUrl: p.featuredImageUrl,
    status: p.status,
    isFeatured: p.isFeatured,
    categoryName: p.category?.name ?? null,
    shop: {
      id: p.shop.id,
      name: p.shop.name,
      slug: p.shop.slug,
      logoUrl: p.shop.logoUrl,
      currency: p.shop.currency,
      isCertified: isShopCurrentlyCertified(p.shop),
    },
  });

  return NextResponse.json({
    products: data.products.map(mapProduct),
    featured: data.featured.map(mapProduct),
    pagination: data.pagination,
  });
}
