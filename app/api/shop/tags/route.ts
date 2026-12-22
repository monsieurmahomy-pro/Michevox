import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUserFromCookie } from "@/lib/current-user";
import { requireOwnedShop, slugify } from "@/lib/shop-access";

const schema = z.object({
  shopId: z.string().min(1),
  name: z.string().min(1),
  color: z.string().optional(),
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

  const tags = await prisma.shopTag.findMany({
    where: { shopId },
    orderBy: { name: "asc" },
    include: { _count: { select: { products: true } } },
  });

  return NextResponse.json({ tags });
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

  const baseSlug = slugify(parsed.data.name);
  let slug = baseSlug;
  let n = 1;
  while (
    await prisma.shopTag.findFirst({
      where: { shopId: parsed.data.shopId, slug },
    })
  ) {
    slug = `${baseSlug}-${n++}`;
  }

  const tag = await prisma.shopTag.create({
    data: {
      shopId: parsed.data.shopId,
      name: parsed.data.name.trim(),
      slug,
      color: parsed.data.color ?? "#6366f1",
    },
  });

  return NextResponse.json({ tag }, { status: 201 });
}
