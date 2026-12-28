"use client";

import { uniqueOptions, variantLabel } from "@/lib/product-variants";
import type { StorefrontProduct } from "@/lib/storefront/types";
import { cn } from "@/lib/utils";

export default function VariantPicker({
  product,
  size,
  color,
  onSize,
  onColor,
}: {
  product: StorefrontProduct;
  size: string;
  color: string;
  onSize: (value: string) => void;
  onColor: (value: string) => void;
}) {
  const variants = (product.variants ?? []).filter((v) => v.stock == null || v.stock > 0);
  const sizes = uniqueOptions(variants.map((v) => v.size));
  const colors = uniqueOptions(variants.map((v) => v.color), 12);
  if (sizes.length === 0 && colors.length === 0) return null;

  function available(nextSize: string, nextColor: string) {
    return variants.some(
      (v) =>
        (sizes.length === 0 || v.size === nextSize) &&
        (colors.length === 0 || v.color === nextColor)
    );
  }

  return (
    <div className="space-y-3">
      {sizes.length > 0 && (
        <div className="space-y-1.5">
          <p className="text-sm font-medium">Taille</p>
          <div className="flex flex-wrap gap-2">
            {sizes.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => onSize(s)}
                className={cn(
                  "min-w-10 rounded-lg border px-3 py-1.5 text-sm",
                  size === s ? "border-foreground bg-foreground text-background" : "hover:border-foreground/40"
                )}
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      )}
      {colors.length > 0 && (
        <div className="space-y-1.5">
          <p className="text-sm font-medium">Couleur</p>
          <div className="flex flex-wrap gap-2">
            {colors.map((c) => {
              const ok = !size || available(size, c);
              return (
                <button
                  key={c}
                  type="button"
                  disabled={!ok}
                  onClick={() => onColor(c)}
                  className={cn(
                    "rounded-lg border px-3 py-1.5 text-sm capitalize",
                    color === c ? "border-foreground bg-foreground text-background" : "hover:border-foreground/40",
                    !ok && "opacity-40 cursor-not-allowed"
                  )}
                >
                  {c}
                </button>
              );
            })}
          </div>
        </div>
      )}
      {size || color ? (
        <p className="text-xs text-muted-foreground">{variantLabel(size, color)}</p>
      ) : null}
    </div>
  );
}
