import { prisma } from "@/lib/prisma";
import { sendWhatsAppTextMessage } from "@/lib/whatsapp";
import { generateAiText } from "@/lib/ai-assistant";
import { assertCanSendMessage, recordSentMessage, waitHumanDelay } from "@/lib/anti-ban";

export async function processAutoReplies(input: {
  userId: string;
  shopId: string | null;
  contactId: string;
  inboundBody: string;
  isFirstMessage: boolean;
}) {
  const rules = await prisma.autoReplyRule.findMany({
    where: {
      userId: input.userId,
      isActive: true,
      OR: [{ shopId: input.shopId }, { shopId: null }],
    },
    orderBy: { priority: "desc" },
  });

  for (const rule of rules) {
    let match = false;
    if (rule.triggerType === "all_inbound") match = true;
    if (rule.triggerType === "first_message" && input.isFirstMessage) match = true;
    if (
      rule.triggerType === "keyword" &&
      rule.triggerValue &&
      input.inboundBody.toLowerCase().includes(rule.triggerValue.toLowerCase())
    ) {
      match = true;
    }
    if (!match) continue;

    let replyBody = rule.responseBody?.trim() ?? "";
    if (rule.useAi || rule.responseType === "ai") {
      const ai = await generateAiText({
        userId: input.userId,
        prompt: `Réponds brièvement et professionnellement à ce message client WhatsApp : "${input.inboundBody}"`,
        mode: "auto_reply",
      });
      if (ai.text) replyBody = ai.text;
    }
    if (!replyBody) continue;

    await assertCanSendMessage({ userId: input.userId, shopId: input.shopId });
    await waitHumanDelay(2, 5);

    const contact = await prisma.contact.findUniqueOrThrow({
      where: { id: input.contactId },
    });

    const result = await sendWhatsAppTextMessage({
      to: contact.phone,
      body: replyBody,
      shopId: input.shopId,
    });

    await recordSentMessage({ userId: input.userId, shopId: input.shopId });

    await prisma.chatMessage.create({
      data: {
        contactId: input.contactId,
        userId: input.userId,
        shopId: input.shopId,
        direction: "outbound",
        messageType: "text",
        body: replyBody,
        waMessageId: result.messages?.[0]?.id ?? null,
        status: "sent",
      },
    });

    return true;
  }

  return false;
}
