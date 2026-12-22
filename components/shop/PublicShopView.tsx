"use client";

import type { StorefrontShop } from "@/lib/storefront/types";
import StorefrontRenderer from "@/components/shop/storefront/StorefrontRenderer";

export default function PublicShopView({
  shop,
  previewBanner,
}: {
  shop: StorefrontShop;
  previewBanner?: boolean;
}) {
  return <StorefrontRenderer shop={shop} previewBanner={previewBanner} />;
}
