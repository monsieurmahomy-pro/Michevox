import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { jwtVerify } from "jose";
import {
  getAppBaseUrl,
  getShopSubdomainFromHost,
  isPlatformApexHost,
  shopPublicUrl,
  shopSubdomainsEnabled,
} from "@/lib/shop-url";

const AUTH_COOKIE_NAME = "michevox_token";

const PLATFORM_PREFIXES = [
  "/dashboard",
  "/kp-admin",
  "/marketplace",
  "/boutiques",
  "/login",
  "/register",
  "/forgot-password",
  "/reset-password",
  "/order",
  "/legal",
  "/contact",
];

async function verifyToken(token: string) {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    return null;
  }

  try {
    const secretKey = new TextEncoder().encode(secret);
    const { payload } = await jwtVerify(token, secretKey, { algorithms: ["HS256"] });
    return payload as { role?: string };
  } catch {
    return null;
  }
}

function withPathAndSearch(base: string, pathname: string, search: string) {
  return `${base}${pathname}${search}`;
}

export async function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  if (process.env.NODE_ENV === "production") {
    const proto = request.headers.get("x-forwarded-proto");
    if (proto === "http") {
      const httpsUrl = request.nextUrl.clone();
      httpsUrl.protocol = "https:";
      return NextResponse.redirect(httpsUrl, 308);
    }
  }
  const host = request.headers.get("host");
  const subdomain = getShopSubdomainFromHost(host);

  const isShopAccount =
    (Boolean(subdomain) && (pathname === "/compte" || pathname.startsWith("/compte/"))) ||
    /^\/shop\/[^/]+\/compte/.test(pathname);

  if (subdomain) {
    if (PLATFORM_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`))) {
      return NextResponse.redirect(new URL(withPathAndSearch(getAppBaseUrl(), pathname, search)));
    }

    if (pathname.startsWith("/shop/")) {
      const parts = pathname.split("/").filter(Boolean);
      const pathSlug = parts[1];
      const rest = `/${parts.slice(2).join("/")}`.replace(/\/$/, "") || "/";
      if (pathSlug && pathSlug !== subdomain) {
        return NextResponse.redirect(new URL(shopPublicUrl(pathSlug, rest, search)));
      }
      const clean = request.nextUrl.clone();
      clean.pathname = rest;
      return NextResponse.redirect(clean);
    }

    if (!pathname.startsWith("/api") && !pathname.startsWith("/_next")) {
      if (isShopAccount) {
        const token = request.cookies.get(AUTH_COOKIE_NAME)?.value;
        if (!token) {
          const loginUrl = request.nextUrl.clone();
          loginUrl.pathname = "/";
          loginUrl.search = "";
          loginUrl.searchParams.set("auth", "login");
          return NextResponse.redirect(loginUrl);
        }
      }
      const rewrittenUrl = request.nextUrl.clone();
      rewrittenUrl.pathname = `/shop/${subdomain}${pathname === "/" ? "" : pathname}`;
      return NextResponse.rewrite(rewrittenUrl);
    }
  }

  if (
    shopSubdomainsEnabled() &&
    isPlatformApexHost(host) &&
    /^\/shop\/[^/]+/.test(pathname)
  ) {
    const parts = pathname.split("/").filter(Boolean);
    const slug = parts[1];
    const rest = `/${parts.slice(2).join("/")}`.replace(/\/$/, "") || "/";
    if (slug) {
      return NextResponse.redirect(new URL(shopPublicUrl(slug, rest, search)), 308);
    }
  }

  const needsAuth =
    pathname.startsWith("/dashboard") ||
    pathname.startsWith("/kp-admin") ||
    isShopAccount;

  if (needsAuth) {
    const token = request.cookies.get(AUTH_COOKIE_NAME)?.value;
    if (!token) {
      if (isShopAccount) {
        const loginUrl = request.nextUrl.clone();
        const slug = subdomain || pathname.split("/")[2];
        loginUrl.pathname = subdomain ? "/" : `/shop/${slug}`;
        loginUrl.search = "";
        loginUrl.searchParams.set("auth", "login");
        return NextResponse.redirect(loginUrl);
      }
      const loginUrl = new URL("/login", request.url);
      if (pathname.startsWith("/kp-admin")) {
        loginUrl.searchParams.set("next", pathname);
      }
      return NextResponse.redirect(loginUrl);
    }

    const payload = await verifyToken(token);
    if (!payload) {
      return NextResponse.redirect(new URL("/login", request.url));
    }

    if (pathname.startsWith("/kp-admin") && payload.role !== "admin") {
      return NextResponse.redirect(new URL("/dashboard", request.url));
    }

    if (pathname.startsWith("/dashboard") && payload.role === "customer") {
      return NextResponse.redirect(new URL("/", request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)"],
};
