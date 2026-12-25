import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUserFromCookie } from "@/lib/current-user";
import { requireShopCustomer } from "@/lib/shop-customer-service";
import { upsertAbandonedCart } from "@/lib/commerce/abandoned-cart";

const schema = z.object({
  items: z.array(
    z.object({
      productId: z.string(),
      title: z.string(),
      quantity: z.number().int().min(1).max(50),
      unitPrice: z.number().nullable(),
    })
  ),
  subtotal: z.number().nonnegative(),
});

export async function POST(
  request: Request,
  { params }: { params: { slug: string } }
) {
  const session = await getCurrentUserFromCookie();
  if (!session) return NextResponse.json({ ok: true });

  try {
    const { membership, shop } = await requireShopCustomer(session.userId, params.slug);
    const parsed = schema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return NextResponse.json({ ok: true });

    await upsertAbandonedCart({
      shopId: shop.id,
      customerUserId: membership.userId,
      customerName: membership.user.name,
      customerPhone: membership.user.phone,
      customerEmail: membership.user.email,
      items: parsed.data.items,
      subtotal: parsed.data.subtotal,
    });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: true });
  }
}
