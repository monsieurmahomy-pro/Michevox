"use client";

import type { StorefrontState } from "@/components/shop/storefront/useStorefront";
import StorefrontCartResolver from "@/components/shop/storefront/carts/StorefrontCartResolver";

export default function StorefrontCart({
  sf,
  accent,
  variant = "light",
  title,
}: {
  sf: StorefrontState;
  accent: string;
  variant?: "light" | "dark";
  title?: string;
}) {
  return <StorefrontCartResolver sf={sf} accent={accent} variant={variant} title={title} />;
}
