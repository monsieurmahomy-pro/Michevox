import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUserFromCookie } from "@/lib/current-user";
import { prisma } from "@/lib/prisma";
import { requireShopCustomer } from "@/lib/shop-customer-service";

export async function GET(
  _request: Request,
  { params }: { params: { slug: string } }
) {
  const session = await getCurrentUserFromCookie();
  if (!session) return NextResponse.json({ error: "Non connecté" }, { status: 401 });

  try {
    const { shop, membership } = await requireShopCustomer(session.userId, params.slug);
    const messages = await prisma.chatMessage.findMany({
      where: {
        shopId: shop.id,
        contactId: membership.contactId,
        channel: "storefront",
      },
      orderBy: { createdAt: "asc" },
      take: 200,
    });
    return NextResponse.json({ messages });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Erreur";
    return NextResponse.json({ error: message }, { status: 403 });
  }
}

const postSchema = z.object({ body: z.string().min(1).max(2000) });

export async function POST(
  request: Request,
  { params }: { params: { slug: string } }
) {
  const session = await getCurrentUserFromCookie();
  if (!session) return NextResponse.json({ error: "Non connecté" }, { status: 401 });

  try {
    const { shop, membership } = await requireShopCustomer(session.userId, params.slug);
    const body = await request.json();
    const parsed = postSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Message invalide" }, { status: 400 });
    }

    const message = await prisma.chatMessage.create({
      data: {
        contactId: membership.contactId,
        userId: shop.userId,
        shopId: shop.id,
        direction: "inbound",
        channel: "storefront",
        body: parsed.data.body.trim(),
        status: "received",
      },
    });

    await prisma.contact.update({
      where: { id: membership.contactId },
      data: { lastContact: new Date() },
    });

    return NextResponse.json({ message }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Erreur";
    return NextResponse.json({ error: message }, { status: 403 });
  }
}
