import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUserFromCookie } from "@/lib/current-user";
import { prisma } from "@/lib/prisma";
import { mahomyChat } from "@/lib/mahomy/chat-service";
import { requireShopCustomer } from "@/lib/shop-customer-service";

const postSchema = z.object({
  message: z.string().min(1).max(2000),
  history: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string(),
      })
    )
    .max(20)
    .optional()
    .default([]),
});

export async function GET(
  _request: Request,
  { params }: { params: { slug: string } }
) {
  const session = await getCurrentUserFromCookie();
  if (!session) {
    return NextResponse.json({ messages: [], customer: null });
  }

  try {
    const { shop, membership } = await requireShopCustomer(session.userId, params.slug);
    const messages = await prisma.chatMessage.findMany({
      where: {
        shopId: shop.id,
        contactId: membership.contactId,
        channel: "mahomy",
      },
      orderBy: { createdAt: "asc" },
      take: 50,
      select: {
        id: true,
        body: true,
        direction: true,
        createdAt: true,
      },
    });
    return NextResponse.json({
      customer: { name: membership.user.name },
      messages: messages.map((m) => ({
        id: m.id,
        role: m.direction === "inbound" ? "user" : "assistant",
        content: m.body,
        createdAt: m.createdAt.toISOString(),
      })),
    });
  } catch {
    return NextResponse.json({ messages: [], customer: null });
  }
}

export async function POST(
  request: Request,
  { params }: { params: { slug: string } }
) {
  try {
    const body = await request.json();
    const parsed = postSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Message invalide" }, { status: 400 });
    }

    const session = await getCurrentUserFromCookie();
    let customerUserId: string | null = null;
    let customerName: string | null = null;
    let contactId: string | null = null;

    if (session?.role === "customer" || session?.role === "admin") {
      try {
        const { membership } = await requireShopCustomer(session.userId, params.slug);
        customerUserId = session.userId;
        customerName = membership.user.name;
        contactId = membership.contactId;
      } catch {
        /* visiteur avec compte mais pas inscrit sur cette boutique */
      }
    }

    const result = await mahomyChat({
      shopSlug: params.slug,
      message: parsed.data.message,
      history: parsed.data.history,
      customerUserId,
      customerName,
      contactId,
    });

    return NextResponse.json({
      reply: result.reply,
      handoff: result.handoff,
      agent: result.agent,
      degraded: result.degraded ?? false,
      warning: result.warning ?? null,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Erreur serveur";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
