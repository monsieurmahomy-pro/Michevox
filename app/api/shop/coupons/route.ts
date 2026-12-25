import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUserFromCookie } from "@/lib/current-user";
import { requireOwnedShop } from "@/lib/shop-access";

const schema = z.object({
  shopId: z.string().min(1),
  code: z.string().min(3).max(24),
  discountType: z.enum(["percentage", "fixed"]),
  discountValue: z.number().positive(),
  minAmount: z.number().nonnegative().nullable().optional(),
  maxUses: z.number().int().positive().nullable().optional(),
  firstOrderOnly: z.boolean().optional(),
  expiresAt: z.string().nullable().optional(),
});

export async function GET(request: Request) {
  const user = await getCurrentUserFromCookie();
  if (!user) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });

  const shopId = new URL(request.url).searchParams.get("shopId");
  if (!shopId) return NextResponse.json({ error: "shopId requis" }, { status: 400 });

  try {
    await requireOwnedShop(user.userId, shopId);
  } catch {
    return NextResponse.json({ error: "Boutique introuvable" }, { status: 404 });
  }

  const coupons = await prisma.shopCoupon.findMany({
    where: { shopId },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({ coupons });
}

export async function POST(request: Request) {
  const user = await getCurrentUserFromCookie();
  if (!user) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Données invalides" }, { status: 400 });
  }
  if (parsed.data.discountType === "percentage" && parsed.data.discountValue > 80) {
    return NextResponse.json({ error: "Réduction maximale : 80 %" }, { status: 400 });
  }

  try {
    await requireOwnedShop(user.userId, parsed.data.shopId);
  } catch {
    return NextResponse.json({ error: "Boutique introuvable" }, { status: 404 });
  }

  const code = parsed.data.code.trim().toUpperCase().replace(/\s+/g, "");
  const coupon = await prisma.shopCoupon.create({
    data: {
      shopId: parsed.data.shopId,
      code,
      discountType: parsed.data.discountType,
      discountValue: parsed.data.discountValue,
      minAmount: parsed.data.minAmount ?? null,
      maxUses: parsed.data.maxUses ?? null,
      firstOrderOnly: parsed.data.firstOrderOnly ?? false,
      expiresAt: parsed.data.expiresAt ? new Date(parsed.data.expiresAt) : null,
    },
  });
  return NextResponse.json({ coupon }, { status: 201 });
}
