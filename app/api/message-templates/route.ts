import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUserFromCookie } from "@/lib/current-user";
import { getAccountOwnerId } from "@/lib/account";

const schema = z.object({
  name: z.string().min(1),
  body: z.string().min(1),
  category: z.string().optional(),
  language: z.string().optional(),
  variables: z.string().optional(),
  waTemplateName: z.string().optional(),
  shopId: z.string().optional().nullable(),
});

export async function GET() {
  const user = await getCurrentUserFromCookie();
  if (!user) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });

  const ownerId = await getAccountOwnerId(user.userId);

  const templates = await prisma.messageTemplate.findMany({
    where: { userId: ownerId },
    orderBy: { updatedAt: "desc" },
  });
  return NextResponse.json({ templates });
}

export async function POST(request: Request) {
  const user = await getCurrentUserFromCookie();
  if (!user) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });

  const ownerId = await getAccountOwnerId(user.userId);

  const parsed = schema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Données invalides" }, { status: 400 });
  }

  const template = await prisma.messageTemplate.create({
    data: { ...parsed.data, userId: ownerId, shopId: parsed.data.shopId ?? null },
  });
  return NextResponse.json({ template }, { status: 201 });
}
