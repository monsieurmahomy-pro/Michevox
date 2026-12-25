"use client";

import { Store, ExternalLink, Loader2, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { shopHref } from "@/lib/shop-url";

type Shop = { id: string; name: string; slug: string };

type PlatformAccess = {
  accessLabel: string;
  maxShops: number;
  used: number;
  canCreate: boolean;
  commissionPercent: number;
};

type Props = {
  shops: Shop[];
  selectedShopId: string;
  onSelect: (id: string) => void;
  platformAccess: PlatformAccess | null;
  loading: boolean;
  selectedShop: Shop | null;
};

export default function ShopSelectorBar({
  shops,
  selectedShopId,
  onSelect,
  platformAccess,
  loading,
  selectedShop,
}: Props) {
  if (shops.length === 0) return null;

  return (
    <div className="flex flex-wrap items-center gap-3 p-3 rounded-xl border bg-card">
      <Store className="h-5 w-5 text-primary shrink-0" />
      <div className="flex-1 min-w-[200px]">
        <label className="text-xs text-muted-foreground block mb-1">Boutique active</label>
        <select
          value={selectedShopId}
          onChange={(e) => onSelect(e.target.value)}
          className="w-full h-9 rounded-lg border bg-background px-3 text-sm font-medium"
        >
          {shops.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
      </div>
      {platformAccess && (
        <p className="text-xs text-muted-foreground flex items-center gap-1.5 max-w-xs">
          <Sparkles className="h-3.5 w-3.5 text-primary shrink-0" />
          Accès gratuit — {platformAccess.used} boutique(s) — commission{" "}
          <span className="font-semibold text-foreground">
            {platformAccess.commissionPercent}%
          </span>{" "}
          par vente
        </p>
      )}
      {loading && <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />}
      {selectedShop && (
        <Button variant="outline" size="sm" asChild>
          <a href={shopHref(selectedShop.slug)} target="_blank" rel="noopener noreferrer">
            <ExternalLink className="h-4 w-4 mr-1" />
            Vitrine
          </a>
        </Button>
      )}
    </div>
  );
}
