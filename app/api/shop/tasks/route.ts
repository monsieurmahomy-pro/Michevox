import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUserFromCookie } from "@/lib/current-user";
import { getAccountOwnerId } from "@/lib/account";

const taskSchema = z.object({
  shopId: z.string().min(1),
  contactId: z.string().min(1),
  title: z.string().min(2),
  description: z.string().optional(),
  dueAt: z.string().datetime().optional(),
  assignedToUserId: z.string().optional(),
});

export async function GET(request: Request) {
  const currentUser = await getCurrentUserFromCookie();
  if (!currentUser) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });

  const ownerId = await getAccountOwnerId(currentUser.userId);
  const shopId = new URL(request.url).searchParams.get("shopId") ?? undefined;
  const status = new URL(request.url).searchParams.get("status") ?? undefined;

  const tasks = await prisma.shopTask.findMany({
    where: {
      shop: { userId: ownerId },
      ...(shopId ? { shopId } : {}),
      ...(status ? { status } : {}),
    },
    orderBy: { createdAt: "desc" },
    take: 100,
    include: {
      contact: { select: { id: true, name: true, phone: true, stage: true } },
      shop: { select: { id: true, name: true, slug: true } },
      assignedTo: { select: { id: true, name: true, email: true } },
    },
  });

  return NextResponse.json({ tasks });
}

export async function POST(request: Request) {
  const currentUser = await getCurrentUserFromCookie();
  if (!currentUser) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });

  const ownerId = await getAccountOwnerId(currentUser.userId);
  const body = await request.json();
  const parsed = taskSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Données invalides" }, { status: 400 });
  }

  const shop = await prisma.shop.findFirst({
    where: { id: parsed.data.shopId, userId: ownerId },
  });
  if (!shop) return NextResponse.json({ error: "Boutique introuvable" }, { status: 404 });

  const contact = await prisma.contact.findFirst({
    where: { id: parsed.data.contactId, userId: ownerId, shopId: shop.id },
  });
  if (!contact) return NextResponse.json({ error: "Contact introuvable" }, { status: 404 });

  const task = await prisma.shopTask.create({
    data: {
      shopId: shop.id,
      contactId: contact.id,
      title: parsed.data.title.trim(),
      description: parsed.data.description?.trim() || null,
      dueAt: parsed.data.dueAt ? new Date(parsed.data.dueAt) : null,
      assignedToUserId: parsed.data.assignedToUserId || null,
      createdByUserId: ownerId,
    },
    include: {
      contact: { select: { id: true, name: true, phone: true } },
      shop: { select: { id: true, name: true, slug: true } },
    },
  });

  return NextResponse.json({ task }, { status: 201 });
}
