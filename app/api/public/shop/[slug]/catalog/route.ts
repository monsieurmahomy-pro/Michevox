import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { shopPublicUrl } from "@/lib/shop-url";
import { effectiveUnitPrice } from "@/lib/commerce/pricing";

function csvEscape(value: string) {
  if (/[",\n]/.test(value)) return `"${value.replace(/"/g, '""')}"`;
  return value;
}

export async function GET(
  _request: Request,
  { params }: { params: { slug: string } }
) {
  const shop = await prisma.shop.findUnique({
    where: { slug: params.slug.toLowerCase() },
    include: {
      products: {
        where: { isPublished: true, status: { not: "out_of_stock" } },
        take: 500,
      },
    },
  });
  if (!shop || !shop.isPublished || shop.isSuspended) {
    return NextResponse.json({ error: "Boutique introuvable" }, { status: 404 });
  }

  const header = [
    "id",
    "title",
    "description",
    "availability",
    "condition",
    "price",
    "link",
    "image_link",
    "brand",
  ];
  const rows = shop.products.map((p) => {
    const price = effectiveUnitPrice(p);
    const priceLabel =
      price == null ? `0 ${shop.currency}` : `${price.toFixed(2)} ${shop.currency}`;
    return [
      p.id,
      csvEscape(p.title),
      csvEscape((p.description ?? p.title).slice(0, 5000)),
      p.stock === 0 ? "out of stock" : "in stock",
      "new",
      priceLabel,
      shopPublicUrl(shop.slug, `/produit/${p.id}`),
      p.featuredImageUrl ?? "",
      csvEscape(shop.name),
    ].join(",");
  });

  const body = [header.join(","), ...rows].join("\n");
  return new NextResponse(body, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Cache-Control": "public, max-age=1800",
      "Content-Disposition": `attachment; filename="${shop.slug}-catalog.csv"`,
    },
  });
}
