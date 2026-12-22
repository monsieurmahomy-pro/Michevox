import { NextResponse } from "next/server";
import { listMarketplaceShops } from "@/lib/marketplace/queries";
import { isShopCurrentlyCertified } from "@/lib/shop/certification-constants";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const shops = await listMarketplaceShops({
    q: searchParams.get("q") ?? undefined,
    certifiedOnly: searchParams.get("certified") === "1",
  });

  return NextResponse.json({
    shops: shops.map((s) => ({
      id: s.id,
      name: s.name,
      slug: s.slug,
      description: s.description,
      logoUrl: s.logoUrl,
      bannerUrl: s.bannerUrl,
      currency: s.currency,
      isCertified: isShopCurrentlyCertified(s),
      productCount: s._count.products,
    })),
  });
}
