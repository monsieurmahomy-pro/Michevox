"use client";

import { useState } from "react";
import Link from "next/link";
import { Store } from "lucide-react";
import CertifiedBadge from "@/components/shop/CertifiedBadge";
import { EmptyState } from "@/components/ui/empty-state";
import ViewToggle, { type CatalogView } from "@/components/ui/view-toggle";
import { excerptWords } from "@/lib/utils";
import { displayImageUrl } from "@/lib/cloudinary-transform";
import { shopHref } from "@/lib/shop-url";

export type BoutiqueCard = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  logoUrl: string | null;
  bannerUrl: string | null;
  isCertified: boolean;
  _count: { products: number };
};

export default function BoutiquesDirectory({ shops }: { shops: BoutiqueCard[] }) {
  const [view, setView] = useState<CatalogView>("grid");

  if (shops.length === 0) {
    return (
      <EmptyState
        icon={Store}
        title="Aucune boutique"
        description="Aucune boutique publiée ne correspond à votre recherche."
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <ViewToggle value={view} onChange={setView} />
      </div>
      {view === "list" ? (
        <div className="space-y-3">
          {shops.map((shop) => {
            const excerpt = excerptWords(shop.description, 20);
            return (
              <Link
                key={shop.id}
                href={shopHref(shop.slug)}
                className="group flex gap-3 sm:gap-4 overflow-hidden rounded-xl border bg-card p-3 shadow-sm hover:shadow-md transition-all"
              >
                {shop.logoUrl ? (
                  <img
                    src={displayImageUrl(shop.logoUrl, 160)}
                    alt={`Logo ${shop.name}`}
                    className="h-16 w-16 sm:h-20 sm:w-20 rounded-lg object-cover shrink-0"
                  />
                ) : (
                  <div className="h-16 w-16 sm:h-20 sm:w-20 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                    <Store className="h-7 w-7 text-primary" />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="font-semibold group-hover:text-primary transition-colors">{shop.name}</h2>
                    {shop.isCertified && <CertifiedBadge compact />}
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {shop._count.products} produit{shop._count.products > 1 ? "s" : ""}
                  </p>
                  {excerpt ? (
                    <p className="text-sm text-muted-foreground mt-1 line-clamp-2 break-words hidden sm:block">
                      {excerpt}
                    </p>
                  ) : null}
                  <span className="mt-1 inline-block text-xs font-medium text-primary">Voir la boutique</span>
                </div>
              </Link>
            );
          })}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {shops.map((shop) => {
            const excerpt = excerptWords(shop.description, 20);
            return (
              <Link
                key={shop.id}
                href={shopHref(shop.slug)}
                className="group overflow-hidden rounded-2xl border bg-card shadow-sm hover:shadow-lg transition-all"
              >
                <div className="relative h-28 bg-gradient-to-br from-primary/20 to-primary/5">
                  {shop.bannerUrl && (
                    <img src={displayImageUrl(shop.bannerUrl, 800)} alt={`Bannière de ${shop.name}`} className="absolute inset-0 w-full h-full object-cover" />
                  )}
                  {shop.isCertified && (
                    <div className="absolute top-3 right-3">
                      <CertifiedBadge compact />
                    </div>
                  )}
                </div>
                <div className="p-4">
                  <div className="flex items-center gap-3 -mt-10 mb-3">
                    {shop.logoUrl ? (
                      <img
                        src={displayImageUrl(shop.logoUrl, 160)}
                        alt={`Logo ${shop.name}`}
                        className="h-16 w-16 rounded-xl border-2 border-background object-cover shadow-sm"
                      />
                    ) : (
                      <div className="h-16 w-16 rounded-xl border-2 border-background bg-primary/10 flex items-center justify-center shadow-sm">
                        <Store className="h-7 w-7 text-primary" />
                      </div>
                    )}
                    <div className="pt-8">
                      <h2 className="font-semibold group-hover:text-primary transition-colors">{shop.name}</h2>
                      <p className="text-xs text-muted-foreground">{shop._count.products} produit(s)</p>
                    </div>
                  </div>
                  {excerpt ? <p className="text-sm text-muted-foreground line-clamp-2 break-words">{excerpt}</p> : null}
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
