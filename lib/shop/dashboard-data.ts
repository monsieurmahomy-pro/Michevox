import { prisma } from "@/lib/prisma";
import { getShopQuota } from "@/lib/subscription";
import { redactShopSecrets } from "@/lib/shop/sanitize-shop";

const MAX_PRODUCTS = 150;
const MAX_ORDERS = 80;

export async function loadDashboardShopData(
  ownerId: string,
  preferredShopId?: string | null
) {
  const shops = await prisma.shop.findMany({
    where: { userId: ownerId },
    include: { _count: { select: { products: true, orders: true } } },
    orderBy: { createdAt: "desc" },
  });

  const activeShop =
    (preferredShopId ? shops.find((s) => s.id === preferredShopId) : null) ??
    shops[0] ??
    null;

  const platformAccess = await getShopQuota(ownerId);

  if (!activeShop) {
    return {
      shops: shops.map(redactShopSecrets),
      activeShopId: null as string | null,
      products: [],
      orders: [],
      categories: [],
      tags: [],
      platformAccess,
    };
  }

  const [products, orders, categories, tags] = await Promise.all([
    prisma.shopProduct.findMany({
      where: { shopId: activeShop.id },
      take: MAX_PRODUCTS,
      include: {
        images: { orderBy: { position: "asc" } },
        tags: { include: { tag: true } },
        category: { select: { id: true, name: true, parentId: true } },
        variants: { orderBy: [{ size: "asc" }, { color: "asc" }] },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.shopOrder.findMany({
      where: { shopId: activeShop.id },
      take: MAX_ORDERS,
      include: { items: true },
      orderBy: { createdAt: "desc" },
    }),
    prisma.shopCategory.findMany({
      where: { shopId: activeShop.id },
      include: { children: { orderBy: { position: "asc" } } },
      orderBy: { position: "asc" },
    }),
    prisma.shopTag.findMany({
      where: { shopId: activeShop.id },
      orderBy: { name: "asc" },
      include: { _count: { select: { products: true } } },
    }),
  ]);

  return {
    shops: shops.map(redactShopSecrets),
    activeShopId: activeShop.id,
    products: products.map((p) => ({
      ...p,
      tagIds: p.tags.map((t) => t.tagId),
      tags: p.tags.map((t) => t.tag),
    })),
    orders: orders.map((o) => ({
      ...o,
      createdAt: o.createdAt.toISOString(),
    })),
    categories,
    tags,
    platformAccess,
  };
}
