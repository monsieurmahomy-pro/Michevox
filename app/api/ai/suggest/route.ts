import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUserFromCookie } from "@/lib/current-user";
import { getAccountOwnerId } from "@/lib/account";
import { generateAiText } from "@/lib/ai-assistant";

const schema = z.object({
  contactId: z.string().optional(),
  prompt: z.string().optional(),
  mode: z
    .enum([
      "suggest_reply",
      "marketing_copy",
      "product_description",
      "performance_insight",
    ])
    .default("suggest_reply"),
});

export async function POST(request: Request) {
  const user = await getCurrentUserFromCookie();
  if (!user) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });

  const ownerId = await getAccountOwnerId(user.userId);

  const parsed = schema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Données invalides" }, { status: 400 });
  }

  let context = "";
  if (parsed.data.contactId) {
    const contact = await prisma.contact.findFirst({
      where: { id: parsed.data.contactId, userId: ownerId },
      include: {
        chatMessages: { orderBy: { createdAt: "desc" }, take: 8 },
      },
    });
    if (contact) {
      context = [
        `Contact: ${contact.name}`,
        `Stage: ${contact.stage}`,
        `Tags: ${contact.tags}`,
        "Messages récents:",
        ...contact.chatMessages.map((m) => `${m.direction}: ${m.body}`),
      ].join("\n");
    }
  }

  const prompt =
    parsed.data.prompt ??
    "Propose une réponse courte et professionnelle au dernier message du client.";

  const result = await generateAiText({
    userId: ownerId,
    prompt,
    mode: parsed.data.mode,
    context,
  });

  return NextResponse.json(result);
}
