import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUserFromCookie } from "@/lib/current-user";

export async function GET(request: Request) {
  const session = await getCurrentUserFromCookie();
  if (!session) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  const unreadOnly = new URL(request.url).searchParams.get("unread") === "1";
  const take = Math.min(Number(new URL(request.url).searchParams.get("limit") ?? 30), 50);

  const notifications = await prisma.appNotification.findMany({
    where: {
      userId: session.userId,
      ...(unreadOnly ? { readAt: null } : {}),
    },
    orderBy: { createdAt: "desc" },
    take,
  });

  const unreadCount = await prisma.appNotification.count({
    where: { userId: session.userId, readAt: null },
  });

  return NextResponse.json({
    notifications: notifications.map((n) => ({
      ...n,
      createdAt: n.createdAt.toISOString(),
      readAt: n.readAt?.toISOString() ?? null,
    })),
    unreadCount,
  });
}

export async function PATCH(request: Request) {
  const session = await getCurrentUserFromCookie();
  if (!session) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  const body = (await request.json()) as { markAllRead?: boolean; ids?: string[] };

  if (body.markAllRead) {
    await prisma.appNotification.updateMany({
      where: { userId: session.userId, readAt: null },
      data: { readAt: new Date() },
    });
    return NextResponse.json({ ok: true });
  }

  if (body.ids?.length) {
    await prisma.appNotification.updateMany({
      where: {
        userId: session.userId,
        id: { in: body.ids },
      },
      data: { readAt: new Date() },
    });
  }

  return NextResponse.json({ ok: true });
}
