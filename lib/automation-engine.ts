import { prisma } from "@/lib/prisma";
import { sendWhatsAppTextMessage } from "@/lib/whatsapp";
import { assertCanSendMessage, recordSentMessage, waitHumanDelay } from "@/lib/anti-ban";

export type AutomationEvent = {
  type: "new_contact" | "stage_change" | "tag_added" | "message_received";
  userId: string;
  contactId: string;
  shopId?: string | null;
  payload?: Record<string, unknown>;
};

type AutomationAction = {
  type: string;
  config?: Record<string, unknown>;
};

function parseActions(json: string): AutomationAction[] {
  try {
    const arr = JSON.parse(json) as AutomationAction[];
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

function matchesTrigger(
  workflow: { trigger: string; triggerConfig: string | null },
  event: AutomationEvent
): boolean {
  if (workflow.trigger !== event.type) return false;
  if (!workflow.triggerConfig) return true;
  try {
    const cfg = JSON.parse(workflow.triggerConfig) as Record<string, string>;
    if (event.type === "stage_change" && cfg.stage) {
      return event.payload?.stage === cfg.stage;
    }
    if (event.type === "tag_added" && cfg.tag) {
      return String(event.payload?.tag ?? "").includes(cfg.tag);
    }
    if (event.type === "message_received" && cfg.keyword) {
      const body = String(event.payload?.body ?? "").toLowerCase();
      return body.includes(cfg.keyword.toLowerCase());
    }
  } catch {
    return true;
  }
  return true;
}

async function executeAction(
  action: AutomationAction,
  event: AutomationEvent
) {
  const contact = await prisma.contact.findUnique({
    where: { id: event.contactId },
  });
  if (!contact) return;

  switch (action.type) {
    case "send_message": {
      const body = String(action.config?.message ?? "").trim();
      if (!body) break;
      await assertCanSendMessage({
        userId: event.userId,
        shopId: event.shopId,
      });
      await waitHumanDelay(2, 6);
      await sendWhatsAppTextMessage({
        to: contact.phone,
        body,
        shopId: event.shopId,
      });
      await recordSentMessage({ userId: event.userId, shopId: event.shopId });
      await prisma.chatMessage.create({
        data: {
          contactId: contact.id,
          userId: event.userId,
          shopId: event.shopId ?? null,
          direction: "outbound",
          messageType: "text",
          body,
          status: "sent",
        },
      });
      break;
    }
    case "notify_agent": {
      const agentId = String(action.config?.agentId ?? contact.assignedToUserId ?? "");
      if (agentId) {
        await prisma.activityLog.create({
          data: {
            type: "automation_notify",
            description: `Notification agent : ${contact.name}`,
            metadata: JSON.stringify({ contactId: contact.id, agentId }),
            userId: event.userId,
          },
        });
      }
      break;
    }
    case "assign_agent": {
      const agentId = String(action.config?.agentId ?? "");
      if (agentId) {
        await prisma.contact.update({
          where: { id: contact.id },
          data: { assignedToUserId: agentId },
        });
        await prisma.conversationAssignment.upsert({
          where: { contactId: contact.id },
          create: {
            contactId: contact.id,
            assignedToId: agentId,
            shopId: event.shopId ?? null,
            status: "open",
          },
          update: { assignedToId: agentId, status: "open" },
        });
      }
      break;
    }
    case "schedule_followup": {
      const hours = Number(action.config?.delayHours ?? 24);
      const message = String(
        action.config?.message ?? "Bonjour, nous revenons vers vous."
      );
      await prisma.scheduledMessage.create({
        data: {
          title: `Relance auto — ${contact.name}`,
          message,
          channel: "whatsapp",
          scheduledAt: new Date(Date.now() + hours * 3600 * 1000),
          userId: event.userId,
          contactId: contact.id,
        },
      });
      break;
    }
    case "update_stage": {
      const stage = String(action.config?.stage ?? "contacted");
      await prisma.contact.update({
        where: { id: contact.id },
        data: { stage },
      });
      break;
    }
    case "add_tag": {
      const tag = String(action.config?.tag ?? "").trim();
      if (tag) {
        const tags = contact.tags ? `${contact.tags},${tag}` : tag;
        await prisma.contact.update({
          where: { id: contact.id },
          data: { tags },
        });
      }
      break;
    }
    default:
      break;
  }
}

export async function runAutomations(event: AutomationEvent) {
  const workflows = await prisma.automationWorkflow.findMany({
    where: {
      userId: event.userId,
      isActive: true,
      ...(event.shopId ? { OR: [{ shopId: event.shopId }, { shopId: null }] } : {}),
    },
  });

  for (const w of workflows) {
    if (!matchesTrigger(w, event)) continue;
    const actions = parseActions(w.actions);
    for (const action of actions) {
      try {
        await executeAction(action, event);
      } catch (err) {
        console.error("[automation]", w.name, action.type, err);
      }
    }
  }
}
