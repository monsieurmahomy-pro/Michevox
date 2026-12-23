import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { jwtVerify } from "jose";

const AUTH_COOKIE_NAME = "michevox_token";

async function verifyToken(token: string) {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    return null;
  }

  try {
    const secretKey = new TextEncoder().encode(secret);
    const { payload } = await jwtVerify(token, secretKey);
    return payload as { role?: string };
  } catch {
    return null;
  }
}

function getSubdomainFromHost(hostHeader: string | null) {
  if (!hostHeader) {
    return null;
  }

  const host = hostHeader.split(":")[0].toLowerCase();
  const rootDomain = (process.env.SHOP_ROOT_DOMAIN ?? "michevox.com").toLowerCase();

  // Production mode: tina.michevox.com -> tina
  if (host.endsWith(`.${rootDomain}`)) {
    const subdomain = host.slice(0, -(`.${rootDomain}`.length));
    const reserved = new Set(["www", "api", "app", "admin", "mail", "cdn", "static"]);
    if (subdomain && !subdomain.includes(".") && !reserved.has(subdomain)) {
      return subdomain;
    }
  }

  // Local dev mode: tina.localhost -> tina
  if (host.endsWith(".localhost")) {
    const subdomain = host.replace(".localhost", "");
    if (subdomain && !subdomain.includes(".")) {
      return subdomain;
    }
  }

  return null;
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const subdomain = getSubdomainFromHost(request.headers.get("host"));

  // Subdomain storefront routing: tina.michevox.com -> /shop/tina
  if (
    subdomain &&
    pathname === "/" &&
    !pathname.startsWith("/api") &&
    !pathname.startsWith("/_next")
  ) {
    const rewrittenUrl = request.nextUrl.clone();
    rewrittenUrl.pathname = `/shop/${subdomain}`;
    return NextResponse.rewrite(rewrittenUrl);
  }

  const needsAuth =
    pathname.startsWith("/dashboard") ||
    pathname.startsWith("/kp-admin") ||
    /^\/shop\/[^/]+\/compte/.test(pathname);

  if (needsAuth) {
    const token = request.cookies.get(AUTH_COOKIE_NAME)?.value;
    if (!token) {
      const loginUrl = new URL("/login", request.url);
      if (pathname.startsWith("/kp-admin")) {
        loginUrl.searchParams.set("next", pathname);
      }
      if (/^\/shop\/[^/]+\/compte/.test(pathname)) {
        const slug = pathname.split("/")[2];
        loginUrl.pathname = `/shop/${slug}`;
        loginUrl.searchParams.set("auth", "login");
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
  matcher: ["/", "/dashboard/:path*", "/kp-admin", "/kp-admin/:path*", "/shop/:slug/compte", "/shop/:slug/compte/:path*"],
};
