"use client";

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { cartesianVariants, variantLabel } from "@/lib/product-variants";

export type VariantDraft = {
  size: string;
  color: string;
  stock: string;
  sku: string;
};

function tokenize(raw: string) {
  return raw
    .split(/[,;/\n]+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export default function ProductVariantEditor({
  sizesText,
  colorsText,
  variants,
  presets,
  onSizesText,
  onColorsText,
  onVariants,
}: {
  sizesText: string;
  colorsText: string;
  variants: VariantDraft[];
  presets: string[];
  onSizesText: (value: string) => void;
  onColorsText: (value: string) => void;
  onVariants: (rows: VariantDraft[]) => void;
}) {
  function rebuild(nextSizes: string, nextColors: string) {
    const matrix = cartesianVariants(tokenize(nextSizes), tokenize(nextColors));
    const prev = new Map(variants.map((v) => [`${v.size}::${v.color}`.toLowerCase(), v]));
    onVariants(
      matrix.map((row) => {
        const found = prev.get(`${row.size}::${row.color}`.toLowerCase());
        return {
          size: row.size,
          color: row.color,
          stock: found?.stock ?? "",
          sku: found?.sku ?? "",
        };
      })
    );
  }

  return (
    <div className="space-y-3 rounded-xl border p-3">
      <div>
        <p className="text-sm font-medium">Tailles et couleurs</p>
        <p className="text-xs text-muted-foreground">
          Comme sur un site de mode : le client choisit sa taille (M, L, XL…) et sa couleur. Le stock est suivi par combinaison.
        </p>
      </div>
      {presets.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {presets.map((size) => (
            <Button
              key={size}
              type="button"
              size="sm"
              variant="outline"
              onClick={() => {
                const current = tokenize(sizesText);
                const next = current.includes(size) ? current : [...current, size];
                const text = next.join(", ");
                onSizesText(text);
                rebuild(text, colorsText);
              }}
            >
              {size}
            </Button>
          ))}
        </div>
      )}
      <div className="grid sm:grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <label className="text-sm font-medium">Tailles</label>
          <Input
            value={sizesText}
            onChange={(e) => {
              onSizesText(e.target.value);
              rebuild(e.target.value, colorsText);
            }}
            placeholder="M, L, XL"
          />
        </div>
        <div className="space-y-1.5">
          <label className="text-sm font-medium">Couleurs</label>
          <Input
            value={colorsText}
            onChange={(e) => {
              onColorsText(e.target.value);
              rebuild(sizesText, e.target.value);
            }}
            placeholder="rouge, bleu, vert"
          />
        </div>
      </div>
      {variants.length > 0 && (
        <div className="space-y-2">
          {variants.map((row, index) => (
            <div key={`${row.size}-${row.color}-${index}`} className="grid grid-cols-3 gap-2 items-center">
              <p className="text-sm truncate">{variantLabel(row.size, row.color) || "Variante"}</p>
              <Input
                placeholder="Stock"
                type="number"
                value={row.stock}
                onChange={(e) =>
                  onVariants(
                    variants.map((v, i) => (i === index ? { ...v, stock: e.target.value } : v))
                  )
                }
              />
              <Input
                placeholder="SKU"
                value={row.sku}
                onChange={(e) =>
                  onVariants(variants.map((v, i) => (i === index ? { ...v, sku: e.target.value } : v)))
                }
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
