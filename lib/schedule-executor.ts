import { prisma } from "@/lib/prisma";
import { sendWhatsAppTextMessage } from "@/lib/whatsapp";

type ExecutionResult = {
  processed: number;
  sent: number;
  failed: number;
};

export async function executeDueScheduledMessages(): Promise<ExecutionResult> {
  const now = new Date();
  const dueMessages = await prisma.scheduledMessage.findMany({
    where: {
      status: "scheduled",
      scheduledAt: { lte: now },
    },
    include: {
      contact: {
        select: { phone: true, shopId: true },
      },
    },
    orderBy: { scheduledAt: "asc" },
    take: 100,
  });

  let sent = 0;
  let failed = 0;

  for (const item of dueMessages) {
    try {
      if (!item.contact?.phone) {
        throw new Error(
          "Aucun contact associe avec numero de telephone pour ce message planifie"
        );
      }

      await sendWhatsAppTextMessage({
        to: item.contact.phone,
        body: item.message,
        shopId: item.contact.shopId,
      });

      await prisma.scheduledMessage.update({
        where: { id: item.id },
        data: {
          status: "sent",
          executedAt: new Date(),
          failureReason: null,
          attemptCount: { increment: 1 },
        },
      });
      sent += 1;
    } catch (error) {
      const message = error instanceof Error ? error.message : "Erreur inconnue";

      await prisma.scheduledMessage.update({
        where: { id: item.id },
        data: {
          status: "failed",
          executedAt: new Date(),
          failureReason: message,
          attemptCount: { increment: 1 },
        },
      });
      failed += 1;
    }
  }

  return {
    processed: dueMessages.length,
    sent,
    failed,
  };
}
