import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUserFromCookie } from "@/lib/current-user";
import { previewCoupon } from "@/lib/commerce/coupons";
import { getRequestIp, rateLimit } from "@/lib/rate-limit";

const schema = z.object({
  code: z.string().min(2).max(24),
  subtotal: z.number().nonnegative(),
});

export async function POST(
  request: Request,
  { params }: { params: { slug: string } }
) {
  const limited = rateLimit(`coupon:${params.slug}:${getRequestIp(request)}`, 20, 15 * 60 * 1000);
  if (!limited.ok) {
    return NextResponse.json({ error: "Trop de tentatives" }, { status: 429 });
  }

  const shop = await prisma.shop.findUnique({
    where: { slug: params.slug.toLowerCase() },
    select: { id: true, isPublished: true, isSuspended: true },
  });
  if (!shop || !shop.isPublished || shop.isSuspended) {
    return NextResponse.json({ error: "Boutique introuvable" }, { status: 404 });
  }

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Données invalides" }, { status: 400 });
  }

  const session = await getCurrentUserFromCookie();
  const result = await previewCoupon({
    shopId: shop.id,
    code: parsed.data.code,
    subtotal: parsed.data.subtotal,
    customerUserId: session?.userId ?? null,
  });

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }
  return NextResponse.json({ coupon: result.coupon });
}
