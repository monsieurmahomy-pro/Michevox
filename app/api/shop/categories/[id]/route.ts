import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUserFromCookie } from "@/lib/current-user";
import { requireOwnedShop } from "@/lib/shop-access";

const schema = z.object({
  name: z.string().min(1).optional(),
  parentId: z.string().nullable().optional(),
  imageUrl: z.string().optional().or(z.literal("")),
  position: z.number().int().optional(),
});

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } }
) {
  const user = await getCurrentUserFromCookie();
  if (!user) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });

  const existing = await prisma.shopCategory.findUnique({
    where: { id: params.id },
  });
  if (!existing) {
    return NextResponse.json({ error: "Catégorie introuvable" }, { status: 404 });
  }

  try {
    await requireOwnedShop(user.userId, existing.shopId);
  } catch {
    return NextResponse.json({ error: "Boutique introuvable" }, { status: 404 });
  }

  const parsed = schema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Données invalides" }, { status: 400 });
  }

  const category = await prisma.shopCategory.update({
    where: { id: params.id },
    data: {
      ...(parsed.data.name !== undefined ? { name: parsed.data.name.trim() } : {}),
      ...(parsed.data.parentId !== undefined ? { parentId: parsed.data.parentId } : {}),
      ...(parsed.data.imageUrl !== undefined
        ? { imageUrl: parsed.data.imageUrl.trim() || null }
        : {}),
      ...(parsed.data.position !== undefined ? { position: parsed.data.position } : {}),
    },
    include: { children: true },
  });

  return NextResponse.json({ category });
}

export async function DELETE(
  _request: Request,
  { params }: { params: { id: string } }
) {
  const user = await getCurrentUserFromCookie();
  if (!user) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });

  const existing = await prisma.shopCategory.findUnique({
    where: { id: params.id },
  });
  if (!existing) {
    return NextResponse.json({ error: "Catégorie introuvable" }, { status: 404 });
  }

  try {
    await requireOwnedShop(user.userId, existing.shopId);
  } catch {
    return NextResponse.json({ error: "Boutique introuvable" }, { status: 404 });
  }

  await prisma.shopProduct.updateMany({
    where: { categoryId: params.id },
    data: { categoryId: null },
  });

  await prisma.shopCategory.delete({ where: { id: params.id } });
  return NextResponse.json({ ok: true });
}
