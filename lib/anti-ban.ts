import { prisma } from "@/lib/prisma";

/** Limite journalière selon jour de warm-up (jour 1 = 50, +50/jour, max 500). */
function dailyLimitForWarmup(warmupDay: number) {
  return Math.min(50 + (warmupDay - 1) * 50, 500);
}

function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

export function randomHumanDelayMs(minSec = 3, maxSec = 12) {
  const min = minSec * 1000;
  const max = maxSec * 1000;
  return Math.floor(min + Math.random() * (max - min + 1));
}

export async function waitHumanDelay(minSec = 3, maxSec = 12) {
  const ms = randomHumanDelayMs(minSec, maxSec);
  await new Promise((r) => setTimeout(r, ms));
}

export async function assertCanSendMessage(input: {
  userId: string;
  shopId?: string | null;
  antiBanEnabled?: boolean;
}) {
  if (input.antiBanEnabled === false) return;

  const dateKey = todayKey();
  const shopId = input.shopId ?? null;

  let quota = await prisma.whatsAppSendQuota.findFirst({
    where: { userId: input.userId, shopId, dateKey },
  });

  if (!quota) {
    const prev = await prisma.whatsAppSendQuota.findFirst({
      where: { userId: input.userId, shopId },
      orderBy: { dateKey: "desc" },
    });
    const warmupDay = prev ? Math.min(prev.warmupDay + 1, 30) : 1;
    quota = await prisma.whatsAppSendQuota.create({
      data: {
        userId: input.userId,
        shopId,
        dateKey,
        sentCount: 0,
        warmupDay,
      },
    });
  }

  const limit = dailyLimitForWarmup(quota.warmupDay);
  if (quota.sentCount >= limit) {
    throw new Error(
      `Limite anti-ban atteinte (${limit} messages/jour, warm-up jour ${quota.warmupDay}). Réessayez demain ou désactivez la limitation pour cette campagne.`
    );
  }
}

export async function recordSentMessage(input: {
  userId: string;
  shopId?: string | null;
}) {
  const dateKey = todayKey();
  const shopId = input.shopId ?? null;

  const quota = await prisma.whatsAppSendQuota.findFirst({
    where: { userId: input.userId, shopId, dateKey },
  });

  if (quota) {
    await prisma.whatsAppSendQuota.update({
      where: { id: quota.id },
      data: { sentCount: { increment: 1 } },
    });
  }
}
