import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUserFromCookie } from "@/lib/current-user";
import { getAccountOwnerId } from "@/lib/account";

const schema = z.object({
  title: z.string().min(1),
  body: z.string().min(1),
  shortcut: z.string().optional(),
  category: z.string().optional(),
  shopId: z.string().optional().nullable(),
});

export async function GET(request: Request) {
  const user = await getCurrentUserFromCookie();
  if (!user) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });

  const ownerId = await getAccountOwnerId(user.userId);

  const shopId = new URL(request.url).searchParams.get("shopId");
  const items = await prisma.quickReply.findMany({
    where: {
      userId: ownerId,
      ...(shopId ? { OR: [{ shopId }, { shopId: null }] } : {}),
    },
    orderBy: { title: "asc" },
  });
  return NextResponse.json({ quickReplies: items });
}

export async function POST(request: Request) {
  const user = await getCurrentUserFromCookie();
  if (!user) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });

  const ownerId = await getAccountOwnerId(user.userId);

  const parsed = schema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Données invalides" }, { status: 400 });
  }

  const item = await prisma.quickReply.create({
    data: { ...parsed.data, userId: ownerId, shopId: parsed.data.shopId ?? null },
  });
  return NextResponse.json({ quickReply: item }, { status: 201 });
}
