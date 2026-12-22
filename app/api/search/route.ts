import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAccountOwnerId } from "@/lib/account";
import { getCurrentUserFromCookie } from "@/lib/current-user";

type SearchResult = {
  id: string;
  type: "contact" | "product" | "order";
  title: string;
  subtitle: string;
  href: string;
};

export async function GET(request: Request) {
  const user = await getCurrentUserFromCookie();
  if (!user) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });

  const query = new URL(request.url).searchParams.get("q")?.trim();
  if (!query || query.length < 2) {
    return NextResponse.json({ results: [] });
  }

  const ownerId = await getAccountOwnerId(user.userId);
  const shops = await prisma.shop.findMany({
    where: { userId: ownerId },
    select: { id: true, name: true, slug: true },
  });
  const shopIds = shops.map((shop) => shop.id);
  const shopNameById = new Map(shops.map((shop) => [shop.id, shop.name]));

  const [contacts, products, orders] = await Promise.all([
    prisma.contact.findMany({
      where: {
        userId: ownerId,
        OR: [
          { name: { contains: query } },
          { phone: { contains: query } },
          { email: { contains: query } },
          { tags: { contains: query } },
        ],
      },
      orderBy: { updatedAt: "desc" },
      take: 6,
    }),
    prisma.shopProduct.findMany({
      where: {
        shopId: { in: shopIds },
        OR: [
          { title: { contains: query } },
          { sku: { contains: query } },
          { description: { contains: query } },
        ],
      },
      orderBy: { updatedAt: "desc" },
      take: 6,
    }),
    prisma.shopOrder.findMany({
      where: {
        shopId: { in: shopIds },
        OR: [
          { id: { contains: query } },
          { customerName: { contains: query } },
          { customerPhone: { contains: query } },
          { customerEmail: { contains: query } },
        ],
      },
      orderBy: { createdAt: "desc" },
      take: 6,
    }),
  ]);

  const results: SearchResult[] = [
    ...contacts.map((contact) => ({
      id: contact.id,
      type: "contact" as const,
      title: contact.name,
      subtitle: contact.phone,
      href: "/dashboard/contacts",
    })),
    ...products.map((product) => ({
      id: product.id,
      type: "product" as const,
      title: product.title,
      subtitle: shopNameById.get(product.shopId) ?? "Produit",
      href: "/dashboard/shop",
    })),
    ...orders.map((order) => ({
      id: order.id,
      type: "order" as const,
      title: `Commande ${order.id.slice(0, 8)}`,
      subtitle: `${order.customerName} - ${order.paymentStatus}`,
      href: "/dashboard/shop",
    })),
  ].slice(0, 12);

  return NextResponse.json({ results });
}
