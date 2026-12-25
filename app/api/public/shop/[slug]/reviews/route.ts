import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUserFromCookie } from "@/lib/current-user";
import { requireShopCustomer } from "@/lib/shop-customer-service";
import { optionalHttpsMediaUrl } from "@/lib/allowed-media";
import { getRequestIp, rateLimit } from "@/lib/rate-limit";

const schema = z.object({
  productId: z.string().min(1),
  rating: z.number().int().min(1).max(5),
  body: z.string().trim().max(1000).optional().or(z.literal("")),
  imageUrl: z.string().optional().or(z.literal("")).refine(optionalHttpsMediaUrl),
});

export async function POST(
  request: Request,
  { params }: { params: { slug: string } }
) {
  const session = await getCurrentUserFromCookie();
  if (!session) {
    return NextResponse.json({ error: "Connectez-vous pour laisser un avis" }, { status: 401 });
  }

  const limited = rateLimit(`review:${session.userId}:${getRequestIp(request)}`, 8, 15 * 60 * 1000);
  if (!limited.ok) {
    return NextResponse.json({ error: "Trop d'avis. Réessayez plus tard." }, { status: 429 });
  }

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Données invalides" }, { status: 400 });
  }

  let shopId: string;
  let customerUserId: string;
  try {
    const { shop, membership } = await requireShopCustomer(session.userId, params.slug);
    shopId = shop.id;
    customerUserId = membership.userId;
  } catch {
    return NextResponse.json({ error: "Compte client requis" }, { status: 403 });
  }

  const purchased = await prisma.shopOrderItem.findFirst({
    where: {
      productId: parsed.data.productId,
      order: {
        shopId,
        customerUserId,
        paymentStatus: { in: ["paid", "free"] },
      },
    },
    select: { id: true },
  });
  if (!purchased) {
    return NextResponse.json(
      { error: "Vous pouvez noter un produit après l'avoir acheté." },
      { status: 403 }
    );
  }

  const review = await prisma.shopProductReview.upsert({
    where: {
      productId_customerUserId: {
        productId: parsed.data.productId,
        customerUserId,
      },
    },
    create: {
      shopId,
      productId: parsed.data.productId,
      customerUserId,
      rating: parsed.data.rating,
      body: parsed.data.body?.trim() || null,
      imageUrl: parsed.data.imageUrl?.trim() || null,
    },
    update: {
      rating: parsed.data.rating,
      body: parsed.data.body?.trim() || null,
      imageUrl: parsed.data.imageUrl?.trim() || null,
    },
  });

  return NextResponse.json({ review }, { status: 201 });
}
