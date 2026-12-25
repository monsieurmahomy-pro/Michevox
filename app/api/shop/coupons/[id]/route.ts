import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUserFromCookie } from "@/lib/current-user";
import { requireOwnedShop } from "@/lib/shop-access";

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } }
) {
  const user = await getCurrentUserFromCookie();
  if (!user) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });

  const coupon = await prisma.shopCoupon.findUnique({ where: { id: params.id } });
  if (!coupon) return NextResponse.json({ error: "Introuvable" }, { status: 404 });
  try {
    await requireOwnedShop(user.userId, coupon.shopId);
  } catch {
    return NextResponse.json({ error: "Introuvable" }, { status: 404 });
  }

  const body = (await request.json().catch(() => null)) as { isActive?: boolean } | null;
  const updated = await prisma.shopCoupon.update({
    where: { id: params.id },
    data: { isActive: Boolean(body?.isActive) },
  });
  return NextResponse.json({ coupon: updated });
}

export async function DELETE(
  _request: Request,
  { params }: { params: { id: string } }
) {
  const user = await getCurrentUserFromCookie();
  if (!user) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });

  const coupon = await prisma.shopCoupon.findUnique({ where: { id: params.id } });
  if (!coupon) return NextResponse.json({ error: "Introuvable" }, { status: 404 });
  try {
    await requireOwnedShop(user.userId, coupon.shopId);
  } catch {
    return NextResponse.json({ error: "Introuvable" }, { status: 404 });
  }

  await prisma.shopCoupon.delete({ where: { id: params.id } });
  return NextResponse.json({ ok: true });
}
