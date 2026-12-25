import type { Metadata } from "next";
import PlatformShell from "@/components/marketplace/PlatformShell";
import MarketplaceCatalog from "@/components/marketplace/MarketplaceCatalog";
import { listMarketplaceCategories, listMarketplaceProducts } from "@/lib/marketplace/queries";
import { toMarketplaceCard } from "@/lib/marketplace/map-product";

export const metadata: Metadata = {
  title: "Marketplace",
  description:
    "Découvrez les produits des boutiques Michevox. Articles certifiés mis en avant, paiement Mobile Money et livraison en Guinée.",
};

export default async function MarketplacePage({
  searchParams,
}: {
  searchParams: { q?: string; certified?: string; page?: string; category?: string; sort?: string };
}) {
  const q = searchParams.q?.trim() ?? "";
  const category = searchParams.category?.trim() ?? "";
  const certifiedOnly = searchParams.certified === "1";
  const sort = searchParams.sort?.trim() ?? "relevance";
  const page = Number(searchParams.page ?? 1) || 1;

  const [data, categories] = await Promise.all([
    listMarketplaceProducts({ q, certifiedOnly, category: category || undefined, sort, page }),
    listMarketplaceCategories(),
  ]);

  return (
    <PlatformShell>
      <MarketplaceCatalog
        products={data.products.map(toMarketplaceCard)}
        featured={data.featured.map(toMarketplaceCard)}
        categories={categories}
        q={q}
        category={category}
        certifiedOnly={certifiedOnly}
        sort={sort}
      />
    </PlatformShell>
  );
}
