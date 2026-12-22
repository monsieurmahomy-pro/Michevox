"use client";

import type { StorefrontShop } from "@/lib/storefront/types";
import { normalizeStorefrontTemplateId } from "@/lib/storefront/templates";
import ClassicTemplate from "@/components/shop/storefront/ClassicTemplate";
import LuxeNoirTemplate from "@/components/shop/storefront/LuxeNoirTemplate";
import PrestigeGoldTemplate from "@/components/shop/storefront/PrestigeGoldTemplate";
import StorefrontMahomyWidget from "@/components/shop/storefront/StorefrontMahomyWidget";

export default function StorefrontRenderer({
  shop,
  previewBanner,
}: {
  shop: StorefrontShop;
  previewBanner?: boolean;
}) {
  const templateId = normalizeStorefrontTemplateId(shop.storefrontTemplateId);
  const accent = shop.themeColor ?? "#25D366";

  const mahomyVariant =
    templateId === "luxe-noir" ? "dark" : templateId === "prestige-gold" ? "gold" : "light";

  const content = (() => {
    switch (templateId) {
      case "luxe-noir":
        return <LuxeNoirTemplate shop={shop} />;
      case "prestige-gold":
        return <PrestigeGoldTemplate shop={shop} />;
      case "classic":
      default:
        return <ClassicTemplate shop={shop} />;
    }
  })();

  return (
    <>
      {previewBanner && (
        <div className="sticky top-0 z-[60] bg-amber-500 text-amber-950 text-center text-sm font-medium py-2 px-4">
          Mode aperçu — cette vue n&apos;est visible que par vous
        </div>
      )}
      {content}
      {!previewBanner && (
        <StorefrontMahomyWidget shop={shop} accent={accent} variant={mahomyVariant} />
      )}
    </>
  );
}
