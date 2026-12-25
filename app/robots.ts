import type { MetadataRoute } from "next";
import { getAppBaseUrl } from "@/lib/shop-url";

export default function robots(): MetadataRoute.Robots {
  const base = getAppBaseUrl();
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/dashboard", "/kp-admin", "/api/", "/shop/", "/reset-password"],
      },
    ],
    sitemap: `${base}/sitemap.xml`,
  };
}
