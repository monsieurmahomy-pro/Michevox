import { prisma } from "@/lib/prisma";

type AiMode =
  | "auto_reply"
  | "suggest_reply"
  | "qualify_lead"
  | "product_description"
  | "marketing_copy"
  | "performance_insight";

export async function getOrCreateAiSettings(userId: string) {
  return prisma.aiSettings.upsert({
    where: { userId },
    create: { userId },
    update: {},
  });
}

export async function generateAiText(input: {
  userId: string;
  prompt: string;
  mode: AiMode;
  context?: string;
}): Promise<{ text: string | null; error?: string }> {
  const settings = await getOrCreateAiSettings(input.userId);
  const apiKey = process.env.OPENAI_API_KEY?.trim();

  if (!apiKey || apiKey.includes("your-")) {
    return {
      text: fallbackHeuristic(input.mode, input.prompt, input.context),
      error: settings.suggestRepliesEnabled
        ? undefined
        : "OPENAI_API_KEY non configuré — réponse heuristique utilisée.",
    };
  }

  const systemParts = [
    settings.systemPrompt ??
      "Tu es un assistant commercial Michevox, concis et professionnel, en français.",
  ];

  if (input.mode === "qualify_lead") {
    systemParts.push(
      "Analyse le prospect et réponds en JSON : {\"score\":0-100,\"stage\":\"new|contacted|qualified|proposal|won|lost\",\"summary\":\"...\"}"
    );
  }

  try {
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: settings.model || "gpt-4o-mini",
        messages: [
          { role: "system", content: systemParts.join("\n") },
          ...(input.context
            ? [{ role: "user", content: `Contexte:\n${input.context}` }]
            : []),
          { role: "user", content: input.prompt },
        ],
        max_tokens: 600,
        temperature: 0.7,
      }),
    });

    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
      error?: { message?: string };
    };

    if (!res.ok) {
      return {
        text: fallbackHeuristic(input.mode, input.prompt, input.context),
        error: data.error?.message ?? "Erreur API OpenAI",
      };
    }

    const text = data.choices?.[0]?.message?.content?.trim() ?? null;
    return { text };
  } catch (e) {
    return {
      text: fallbackHeuristic(input.mode, input.prompt, input.context),
      error: e instanceof Error ? e.message : "Erreur IA",
    };
  }
}

function fallbackHeuristic(mode: AiMode, prompt: string, context?: string): string {
  switch (mode) {
    case "suggest_reply":
      return "Bonjour ! Merci pour votre message. Comment puis-je vous aider aujourd'hui ?";
    case "auto_reply":
      return "Merci pour votre message. Un conseiller vous répondra très bientôt.";
    case "product_description":
      return `Découvrez ce produit de qualité. ${prompt.slice(0, 120)}`;
    case "marketing_copy":
      return `Offre spéciale — contactez-nous sur WhatsApp pour en profiter. ${prompt.slice(0, 80)}`;
    case "qualify_lead":
      return JSON.stringify({
        score: 40,
        stage: "contacted",
        summary: "Prospect à qualifier (configurez OPENAI_API_KEY pour une analyse avancée).",
      });
    case "performance_insight":
      return "Augmentez vos relances sur les contacts « new » et programmez des campagnes ciblées par tags.";
    default:
      return context ? `Suite à : ${context.slice(0, 100)}` : "Message généré par Michevox.";
  }
}

export async function qualifyContactWithAi(userId: string, contactId: string) {
  const contact = await prisma.contact.findFirst({
    where: { id: contactId, userId },
    include: {
      chatMessages: { orderBy: { createdAt: "desc" }, take: 10 },
    },
  });
  if (!contact) return null;

  const history = contact.chatMessages
    .map((m) => `${m.direction}: ${m.body}`)
    .join("\n");

  const { text } = await generateAiText({
    userId,
    mode: "qualify_lead",
    prompt: `Contact: ${contact.name}, stage: ${contact.stage}, tags: ${contact.tags}`,
    context: history || contact.notes || "",
  });

  if (!text) return null;

  try {
    const parsed = JSON.parse(text) as {
      score?: number;
      stage?: string;
      summary?: string;
    };
    if (parsed.score != null) {
      await prisma.contact.update({
        where: { id: contactId },
        data: {
          score: Math.min(100, Math.max(0, parsed.score)),
          ...(parsed.stage ? { stage: parsed.stage } : {}),
          notes: parsed.summary
            ? `${contact.notes ? contact.notes + "\n" : ""}[IA] ${parsed.summary}`
            : contact.notes,
        },
      });
    }
    return parsed;
  } catch {
    return { summary: text };
  }
}
