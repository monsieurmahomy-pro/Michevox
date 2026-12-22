import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUserFromCookie } from "@/lib/current-user";
import { requireOwnedShop } from "@/lib/shop-access";

export async function DELETE(
  _request: Request,
  { params }: { params: { id: string } }
) {
  const user = await getCurrentUserFromCookie();
  if (!user) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });

  const existing = await prisma.shopTag.findUnique({ where: { id: params.id } });
  if (!existing) {
    return NextResponse.json({ error: "Tag introuvable" }, { status: 404 });
  }

  try {
    await requireOwnedShop(user.userId, existing.shopId);
  } catch {
    return NextResponse.json({ error: "Boutique introuvable" }, { status: 404 });
  }

  await prisma.shopTag.delete({ where: { id: params.id } });
  return NextResponse.json({ ok: true });
}
