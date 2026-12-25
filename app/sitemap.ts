import type { MetadataRoute } from "next";
import { prisma } from "@/lib/prisma";
import { getAppBaseUrl, shopPublicUrl } from "@/lib/shop-url";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = getAppBaseUrl();
  const now = new Date();
  const pages: MetadataRoute.Sitemap = [
    "",
    "/marketplace",
    "/boutiques",
    "/login",
    "/register",
    "/contact",
    "/legal/cgu",
    "/legal/confidentialite",
    "/legal/mentions",
    "/legal/cookies",
    "/legal/marketplace",
  ].map((path) => ({
    url: `${base}${path}`,
    lastModified: now,
    changeFrequency: path === "" || path === "/marketplace" ? "daily" : "weekly",
    priority: path === "" ? 1 : 0.7,
  }));

  try {
    const shops = await prisma.shop.findMany({
      where: { isPublished: true, isSuspended: false },
      select: { slug: true, updatedAt: true },
      take: 2000,
    });
    for (const shop of shops) {
      pages.push({
        url: shopPublicUrl(shop.slug),
        lastModified: shop.updatedAt,
        changeFrequency: "weekly",
        priority: 0.6,
      });
    }
  } catch {
    /* sitemap statique si la base est indisponible */
  }

  return pages;
}
