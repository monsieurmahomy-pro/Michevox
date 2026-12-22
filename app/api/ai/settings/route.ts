import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUserFromCookie } from "@/lib/current-user";
import { getOrCreateAiSettings } from "@/lib/ai-assistant";
import { prisma } from "@/lib/prisma";

const schema = z.object({
  autoReplyEnabled: z.boolean().optional(),
  suggestRepliesEnabled: z.boolean().optional(),
  qualifyLeadsEnabled: z.boolean().optional(),
  systemPrompt: z.string().optional().nullable(),
  model: z.string().optional(),
});

export async function GET() {
  const user = await getCurrentUserFromCookie();
  if (!user) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });

  const settings = await getOrCreateAiSettings(user.userId);
  const hasOpenAi = Boolean(
    process.env.OPENAI_API_KEY?.trim() &&
      !process.env.OPENAI_API_KEY.includes("your-")
  );
  return NextResponse.json({ settings, hasOpenAi });
}

export async function PATCH(request: Request) {
  const user = await getCurrentUserFromCookie();
  if (!user) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });

  const parsed = schema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Données invalides" }, { status: 400 });
  }

  const settings = await prisma.aiSettings.upsert({
    where: { userId: user.userId },
    create: { userId: user.userId, ...parsed.data },
    update: parsed.data,
  });
  return NextResponse.json({ settings });
}
