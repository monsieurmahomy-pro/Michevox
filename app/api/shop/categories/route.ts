import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUserFromCookie } from "@/lib/current-user";
import { requireOwnedShop, slugify } from "@/lib/shop-access";

const schema = z.object({
  shopId: z.string().min(1),
  name: z.string().min(1),
  parentId: z.string().nullable().optional(),
  imageUrl: z.string().optional().or(z.literal("")),
  position: z.number().int().optional(),
});

export async function GET(request: Request) {
  const user = await getCurrentUserFromCookie();
  if (!user) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });

  const shopId = new URL(request.url).searchParams.get("shopId");
  if (!shopId) {
    return NextResponse.json({ error: "shopId requis" }, { status: 400 });
  }

  try {
    await requireOwnedShop(user.userId, shopId);
  } catch {
    return NextResponse.json({ error: "Boutique introuvable" }, { status: 404 });
  }

  const categories = await prisma.shopCategory.findMany({
    where: { shopId },
    include: { children: { orderBy: { position: "asc" } } },
    orderBy: { position: "asc" },
  });

  return NextResponse.json({ categories });
}

export async function POST(request: Request) {
  const user = await getCurrentUserFromCookie();
  if (!user) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });

  const parsed = schema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Données invalides" }, { status: 400 });
  }

  try {
    await requireOwnedShop(user.userId, parsed.data.shopId);
  } catch {
    return NextResponse.json({ error: "Boutique introuvable" }, { status: 404 });
  }

  if (parsed.data.parentId) {
    const parent = await prisma.shopCategory.findFirst({
      where: { id: parsed.data.parentId, shopId: parsed.data.shopId },
    });
    if (!parent) {
      return NextResponse.json({ error: "Catégorie parente introuvable" }, { status: 400 });
    }
  }

  const baseSlug = slugify(parsed.data.name);
  let slug = baseSlug;
  let n = 1;
  while (
    await prisma.shopCategory.findFirst({
      where: { shopId: parsed.data.shopId, slug },
    })
  ) {
    slug = `${baseSlug}-${n++}`;
  }

  const category = await prisma.shopCategory.create({
    data: {
      shopId: parsed.data.shopId,
      parentId: parsed.data.parentId ?? null,
      name: parsed.data.name.trim(),
      slug,
      imageUrl: parsed.data.imageUrl?.trim() || null,
      position: parsed.data.position ?? 0,
    },
    include: { children: true },
  });

  return NextResponse.json({ category }, { status: 201 });
}
