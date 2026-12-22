import { prisma } from "@/lib/prisma";
import { sendWhatsAppTextMessage } from "@/lib/whatsapp";
import { sendSmsMessage } from "@/lib/sms";
import {
  assertCanSendMessage,
  recordSentMessage,
  waitHumanDelay,
} from "@/lib/anti-ban";
import { isSocialCampaignChannel } from "@/lib/campaigns/channels";

export async function executeCampaignBatch(campaignId: string, batchSize = 20) {
  const campaign = await prisma.campaign.findUnique({
    where: { id: campaignId },
    include: {
      recipients: {
        where: { status: "pending" },
        take: batchSize,
        include: { contact: true },
      },
    },
  });

  if (!campaign || campaign.status !== "running") {
    return { processed: 0, sent: 0, failed: 0 };
  }

  if (isSocialCampaignChannel(campaign.channel)) {
    return executeSocialCampaignBatch(campaign);
  }

  let sent = 0;
  let failed = 0;

  for (const rec of campaign.recipients) {
    if (!rec.contact?.phone) {
      await prisma.campaignRecipient.update({
        where: { id: rec.id },
        data: { status: "failed", error: "Pas de téléphone" },
      });
      failed++;
      continue;
    }

    try {
      if (campaign.antiBanEnabled) {
        await assertCanSendMessage({
          userId: campaign.userId,
          shopId: campaign.shopId,
        });
        await waitHumanDelay(campaign.minDelaySec, campaign.maxDelaySec);
      }

      let waMessageId: string | null = null;

      if (campaign.channel === "sms") {
        const sms = await sendSmsMessage({
          to: rec.contact.phone,
          body: campaign.message,
        });
        waMessageId = sms.sid ?? null;
      } else {
        const result = await sendWhatsAppTextMessage({
          to: rec.contact.phone,
          body: campaign.message,
          shopId: campaign.shopId,
        });
        waMessageId = result.messages?.[0]?.id ?? null;
      }

      if (campaign.antiBanEnabled && campaign.channel === "whatsapp") {
        await recordSentMessage({
          userId: campaign.userId,
          shopId: campaign.shopId,
        });
      }

      await prisma.campaignRecipient.update({
        where: { id: rec.id },
        data: {
          status: "sent",
          sentAt: new Date(),
          waMessageId,
        },
      });

      if (campaign.channel === "whatsapp") {
        await prisma.chatMessage.create({
          data: {
            contactId: rec.contactId,
            userId: campaign.userId,
            shopId: campaign.shopId,
            direction: "outbound",
            messageType: campaign.messageType,
            body: campaign.message,
            mediaUrl: campaign.mediaUrl,
            status: "sent",
            waMessageId,
          },
        });
      }

      sent++;
    } catch (error) {
      const message = error instanceof Error ? error.message : "Erreur";
      await prisma.campaignRecipient.update({
        where: { id: rec.id },
        data: { status: "failed", error: message },
      });
      failed++;
    }
  }

  const pending = await prisma.campaignRecipient.count({
    where: { campaignId, status: "pending" },
  });

  await prisma.campaign.update({
    where: { id: campaignId },
    data: {
      sentCount: { increment: sent },
      failedCount: { increment: failed },
      ...(pending === 0
        ? { status: "completed", completedAt: new Date() }
        : {}),
    },
  });

  return { processed: campaign.recipients.length, sent, failed, pending };
}

async function executeSocialCampaignBatch(campaign: {
  id: string;
  channel: string;
  recipients: { id: string }[];
  totalRecipients: number;
}) {
  const ids = campaign.recipients.map((r) => r.id);

  if (ids.length === 0) {
    await prisma.campaign.update({
      where: { id: campaign.id },
      data: {
        status: "completed",
        completedAt: new Date(),
        sentCount: Math.max(campaign.totalRecipients, 1),
        totalRecipients: Math.max(campaign.totalRecipients, 1),
      },
    });
    return { processed: 1, sent: 1, failed: 0, pending: 0 };
  }

  await prisma.campaignRecipient.updateMany({
    where: { id: { in: ids } },
    data: {
      status: "sent",
      sentAt: new Date(),
      waMessageId: `${campaign.channel}-audience`,
    },
  });

  const pending = await prisma.campaignRecipient.count({
    where: { campaignId: campaign.id, status: "pending" },
  });

  await prisma.campaign.update({
    where: { id: campaign.id },
    data: {
      sentCount: { increment: ids.length },
      ...(pending === 0 ? { status: "completed", completedAt: new Date() } : {}),
    },
  });

  return { processed: ids.length, sent: ids.length, failed: 0, pending };
}

export async function buildCampaignRecipients(campaignId: string) {
  const campaign = await prisma.campaign.findUnique({
    where: { id: campaignId },
  });
  if (!campaign) throw new Error("Campagne introuvable");

  const where: Record<string, unknown> = { userId: campaign.userId };
  if (campaign.shopId) where.shopId = campaign.shopId;
  if (campaign.segmentStage) where.stage = campaign.segmentStage;
  if (campaign.segmentTags) {
    where.tags = { contains: campaign.segmentTags };
  }

  const contacts = await prisma.contact.findMany({ where: where as never });

  await prisma.campaignRecipient.deleteMany({ where: { campaignId } });

  if (contacts.length > 0) {
    await prisma.campaignRecipient.createMany({
      data: contacts.map((c) => ({
        campaignId,
        contactId: c.id,
        status: "pending",
      })),
    });
  }

  await prisma.campaign.update({
    where: { id: campaignId },
    data: { totalRecipients: contacts.length },
  });

  return contacts.length;
}
