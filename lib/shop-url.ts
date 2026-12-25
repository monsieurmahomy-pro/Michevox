export const RESERVED_SHOP_SLUGS = [
  "www",
  "api",
  "app",
  "admin",
  "mail",
  "cdn",
  "static",
  "assets",
  "marketplace",
  "boutiques",
  "login",
  "register",
  "dashboard",
  "kp-admin",
  "shop",
  "status",
  "support",
  "help",
  "docs",
  "auth",
  "account",
  "billing",
  "michevox",
  "www2",
  "ftp",
] as const;

export function getShopRootDomain() {
  return (
    process.env.NEXT_PUBLIC_SHOP_ROOT_DOMAIN ||
    process.env.SHOP_ROOT_DOMAIN ||
    "michevox.com"
  )
    .toLowerCase()
    .replace(/^www\./, "")
    .trim();
}

export function shopSubdomainsEnabled() {
  if (process.env.NEXT_PUBLIC_SHOP_USE_SUBDOMAINS === "false") return false;
  if (process.env.NEXT_PUBLIC_SHOP_USE_SUBDOMAINS === "true") return true;
  return process.env.NODE_ENV === "production";
}

export function getAppBaseUrl() {
  const explicit = (
    process.env.NEXT_PUBLIC_APP_BASE_URL ||
    process.env.APP_BASE_URL ||
    ""
  ).replace(/\/$/, "");
  if (explicit) return explicit;
  const root = getShopRootDomain();
  if (root === "localhost" || root.endsWith(".localhost")) {
    return "http://localhost:3000";
  }
  return `https://${root}`;
}

export function isReservedShopSlug(slug: string) {
  return (RESERVED_SHOP_SLUGS as readonly string[]).includes(slug.toLowerCase().trim());
}

export function normalizeShopPath(slug: string, path = "/") {
  let p = path.startsWith("/") ? path : `/${path}`;
  const prefix = `/shop/${slug.toLowerCase()}`;
  if (p === prefix) return "/";
  if (p.startsWith(`${prefix}/`)) p = p.slice(prefix.length);
  return p || "/";
}

export function shopHostLabel(slug: string) {
  return `${slug.toLowerCase().trim()}.${getShopRootDomain()}`;
}

export function shopPublicUrl(slug: string, path = "/", search = "") {
  const s = slug.toLowerCase().trim();
  const p = normalizeShopPath(s, path);
  const q = !search ? "" : search.startsWith("?") ? search : `?${search}`;
  if (shopSubdomainsEnabled()) {
    const base = getAppBaseUrl();
    const protocol = base.startsWith("http://") ? "http" : "https";
    return `${protocol}://${shopHostLabel(s)}${p === "/" ? "" : p}${q}`;
  }
  return `${getAppBaseUrl()}/shop/${s}${p === "/" ? "" : p}${q}`;
}

export function platformUrl(path = "/") {
  const p = path.startsWith("/") ? path : `/${path}`;
  return `${getAppBaseUrl()}${p === "/" ? "" : p}`;
}

export function shopHref(slug: string, path = "/", search = "") {
  return shopPublicUrl(slug, path, search);
}

export function getShopSubdomainFromHost(hostHeader: string | null) {
  if (!hostHeader) return null;
  const host = hostHeader.split(":")[0].toLowerCase();
  const rootDomain = getShopRootDomain();

  if (host.endsWith(`.${rootDomain}`)) {
    const subdomain = host.slice(0, -(`.${rootDomain}`.length));
    if (subdomain && !subdomain.includes(".") && !isReservedShopSlug(subdomain)) {
      return subdomain;
    }
  }

  if (host.endsWith(".localhost")) {
    const subdomain = host.replace(".localhost", "");
    if (subdomain && !subdomain.includes(".") && !isReservedShopSlug(subdomain)) {
      return subdomain;
    }
  }

  return null;
}

export function isPlatformApexHost(hostHeader: string | null) {
  if (!hostHeader) return false;
  const host = hostHeader.split(":")[0].toLowerCase();
  const root = getShopRootDomain();
  if (host === root || host === `www.${root}`) return true;
  if (host.endsWith(".vercel.app")) return true;
  return false;
}
