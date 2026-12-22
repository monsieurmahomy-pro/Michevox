import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUserFromCookie } from "@/lib/current-user";

const schema = z.object({
  name: z.string().min(1),
  triggerType: z.enum(["keyword", "first_message", "all_inbound"]),
  triggerValue: z.string().optional(),
  responseType: z.enum(["text", "template", "ai"]).optional(),
  responseBody: z.string().optional(),
  useAi: z.boolean().optional(),
  isActive: z.boolean().optional(),
  shopId: z.string().optional().nullable(),
  priority: z.number().optional(),
});

export async function GET() {
  const user = await getCurrentUserFromCookie();
  if (!user) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });

  const rules = await prisma.autoReplyRule.findMany({
    where: { userId: user.userId },
    orderBy: { priority: "desc" },
  });
  return NextResponse.json({ rules });
}

export async function POST(request: Request) {
  const user = await getCurrentUserFromCookie();
  if (!user) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });

  const parsed = schema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Données invalides" }, { status: 400 });
  }

  const rule = await prisma.autoReplyRule.create({
    data: { ...parsed.data, userId: user.userId, shopId: parsed.data.shopId ?? null },
  });
  return NextResponse.json({ rule }, { status: 201 });
}
