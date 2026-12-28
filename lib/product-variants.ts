import { prisma } from "@/lib/prisma";

export type VariantInput = {
  size?: string | null;
  color?: string | null;
  sku?: string | null;
  stock?: number | null;
  imageUrl?: string | null;
  isActive?: boolean;
};

export function normalizeOption(value: string | null | undefined, max = 24) {
  return (value ?? "").trim().slice(0, max);
}

export function uniqueOptions(values: string[], maxItems = 20) {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of values) {
    const v = normalizeOption(raw);
    if (!v) continue;
    const key = v.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(v);
    if (out.length >= maxItems) break;
  }
  return out;
}

export function cartesianVariants(sizes: string[], colors: string[]): { size: string; color: string }[] {
  const s = uniqueOptions(sizes);
  const c = uniqueOptions(colors, 12);
  if (s.length === 0 && c.length === 0) return [];
  if (s.length === 0) return c.map((color) => ({ size: "", color }));
  if (c.length === 0) return s.map((size) => ({ size, color: "" }));
  const rows: { size: string; color: string }[] = [];
  for (const size of s) {
    for (const color of c) rows.push({ size, color });
  }
  return rows;
}

export function variantLabel(size?: string | null, color?: string | null) {
  const parts = [size, color].map((v) => (v ?? "").trim()).filter(Boolean);
  return parts.join(" · ");
}

export async function replaceProductVariants(productId: string, variants: VariantInput[]) {
  const cleaned = variants
    .map((v) => ({
      size: normalizeOption(v.size),
      color: normalizeOption(v.color),
      sku: v.sku?.trim() || null,
      stock: v.stock == null || Number.isNaN(v.stock) ? null : Math.max(0, Math.floor(v.stock)),
      imageUrl: v.imageUrl?.trim() || null,
      isActive: v.isActive !== false,
    }))
    .filter((v) => v.size || v.color);

  const unique = new Map<string, (typeof cleaned)[number]>();
  for (const row of cleaned) unique.set(`${row.size}::${row.color}`.toLowerCase(), row);
  const rows = Array.from(unique.values()).slice(0, 80);

  await prisma.shopProductVariant.deleteMany({ where: { productId } });
  if (rows.length > 0) {
    await prisma.shopProductVariant.createMany({
      data: rows.map((row) => ({ productId, ...row })),
    });
  }

  const definedStocks = rows.map((r) => r.stock).filter((s): s is number => s != null);
  const stockSum = definedStocks.length === rows.length && rows.length > 0
    ? definedStocks.reduce((a, b) => a + b, 0)
    : null;

  await prisma.shopProduct.update({
    where: { id: productId },
    data: {
      hasVariants: rows.length > 0,
      stock: rows.length > 0 ? stockSum : undefined,
    },
  });

  return prisma.shopProductVariant.findMany({
    where: { productId },
    orderBy: [{ size: "asc" }, { color: "asc" }],
  });
}

export const productVariantSelect = {
  id: true,
  size: true,
  color: true,
  sku: true,
  stock: true,
  imageUrl: true,
  isActive: true,
} as const;
