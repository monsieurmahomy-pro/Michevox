import { prisma } from "@/lib/prisma";

export type NotificationInput = {
  userId: string;
  type: string;
  title: string;
  body?: string;
  href?: string;
  metadata?: Record<string, unknown>;
};

export async function createNotification(input: NotificationInput) {
  return prisma.appNotification.create({
    data: {
      userId: input.userId,
      type: input.type,
      title: input.title,
      body: input.body ?? null,
      href: input.href ?? null,
      metadata: input.metadata ? JSON.stringify(input.metadata) : null,
    },
  });
}

export async function notifyPlatformAdmins(
  input: Omit<NotificationInput, "userId">
) {
  const admins = await prisma.user.findMany({
    where: { role: "admin", isActive: true },
    select: { id: true },
  });
  if (admins.length === 0) return [];

  await prisma.appNotification.createMany({
    data: admins.map((a) => ({
      userId: a.id,
      type: input.type,
      title: input.title,
      body: input.body ?? null,
      href: input.href ?? null,
      metadata: input.metadata ? JSON.stringify(input.metadata) : null,
    })),
  });
  return admins;
}

export async function notifyShopOwner(
  shopId: string,
  input: Omit<NotificationInput, "userId">
) {
  const shop = await prisma.shop.findUnique({
    where: { id: shopId },
    select: { userId: true },
  });
  if (!shop) return null;
  return createNotification({ ...input, userId: shop.userId });
}
