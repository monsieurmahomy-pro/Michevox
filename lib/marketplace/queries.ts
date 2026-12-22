import { prisma } from "@/lib/prisma";
import { certifiedShopWhere } from "@/lib/shop/certification-constants";

const publicShopWhere = {
  isPublished: true,
  isSuspended: false,
};

const productInclude = {
  shop: {
    select: {
      id: true,
      name: true,
      slug: true,
      logoUrl: true,
      currency: true,
      isCertified: true,
      certificationExpiresAt: true,
    },
  },
  category: { select: { id: true, name: true } },
  images: { orderBy: { position: "asc" as const }, take: 6 },
};

export async function listMarketplaceCategories() {
  const rows = await prisma.shopCategory.findMany({
    where: {
      shop: publicShopWhere,
      products: { some: { isPublished: true, status: { not: "out_of_stock" } } },
    },
    select: { name: true },
    orderBy: { name: "asc" },
  });
  return Array.from(new Set(rows.map((r) => r.name).filter(Boolean)));
}

export async function listMarketplaceProducts(input: {
  q?: string;
  certifiedOnly?: boolean;
  category?: string;
  sort?: string;
  page?: number;
  limit?: number;
}) {
  const page = Math.max(input.page ?? 1, 1);
  const limit = Math.min(Math.max(input.limit ?? 30, 1), 60);
  const skip = (page - 1) * limit;
  const q = input.q?.trim();
  const category = input.category?.trim();

  const where = {
    isPublished: true,
    status: { not: "out_of_stock" },
    shop: {
      ...publicShopWhere,
      ...(input.certifiedOnly ? certifiedShopWhere() : {}),
    },
    ...(category ? { category: { name: category } } : {}),
    ...(q
      ? {
          OR: [
            { title: { contains: q } },
            { description: { contains: q } },
            { shop: { name: { contains: q } } },
            { category: { name: { contains: q } } },
          ],
        }
      : {}),
  };

  const orderBy =
    input.sort === "price_asc"
      ? [{ price: "asc" as const }, { createdAt: "desc" as const }]
      : input.sort === "price_desc"
        ? [{ price: "desc" as const }, { createdAt: "desc" as const }]
        : input.sort === "name"
          ? [{ title: "asc" as const }]
          : [
              { shop: { isCertified: "desc" as const } },
              { isFeatured: "desc" as const },
              { createdAt: "desc" as const },
            ];

  const [products, total, featured] = await Promise.all([
    prisma.shopProduct.findMany({
      where,
      skip,
      take: limit,
      orderBy,
      include: productInclude,
    }),
    prisma.shopProduct.count({ where }),
    input.certifiedOnly || q || category
      ? Promise.resolve([])
      : prisma.shopProduct.findMany({
          where: {
            isPublished: true,
            status: { not: "out_of_stock" },
            shop: { ...publicShopWhere, ...certifiedShopWhere() },
          },
          take: 10,
          orderBy: [{ isFeatured: "desc" }, { createdAt: "desc" }],
          include: productInclude,
        }),
  ]);

  return {
    products,
    featured,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
}

export async function listMarketplaceShops(input: { q?: string; certifiedOnly?: boolean }) {
  const q = input.q?.trim();

  const shops = await prisma.shop.findMany({
    where: {
      ...publicShopWhere,
      ...(input.certifiedOnly ? certifiedShopWhere() : {}),
      ...(q
        ? {
            OR: [{ name: { contains: q } }, { description: { contains: q } }, { slug: { contains: q } }],
          }
        : {}),
    },
    orderBy: [{ isCertified: "desc" }, { createdAt: "desc" }],
    take: 80,
    include: {
      _count: { select: { products: { where: { isPublished: true } } } },
    },
  });

  return shops;
}

export async function getMarketplaceProduct(id: string) {
  return prisma.shopProduct.findFirst({
    where: {
      id,
      isPublished: true,
      shop: publicShopWhere,
    },
    include: {
      shop: {
        select: {
          id: true,
          name: true,
          slug: true,
          logoUrl: true,
          bannerUrl: true,
          description: true,
          currency: true,
          isCertified: true,
          certificationExpiresAt: true,
        },
      },
      category: { select: { id: true, name: true } },
      images: { orderBy: { position: "asc" } },
    },
  });
}

export async function getSimilarMarketplaceProducts(product: {
  id: string;
  shopId: string;
  categoryId: string | null;
}) {
  return prisma.shopProduct.findMany({
    where: {
      id: { not: product.id },
      isPublished: true,
      status: { not: "out_of_stock" },
      shop: publicShopWhere,
      OR: [
        ...(product.categoryId ? [{ categoryId: product.categoryId }] : []),
        { shopId: product.shopId },
      ],
    },
    take: 10,
    orderBy: [
      { shop: { isCertified: "desc" } },
      { isFeatured: "desc" },
      { createdAt: "desc" },
    ],
    include: productInclude,
  });
}
