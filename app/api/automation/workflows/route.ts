import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUserFromCookie } from "@/lib/current-user";

const schema = z.object({
  name: z.string().min(1),
  description: z.string().optional(),
  trigger: z.enum([
    "new_contact",
    "stage_change",
    "tag_added",
    "message_received",
  ]),
  triggerConfig: z.string().optional(),
  actions: z.string().min(2),
  visualLayout: z.string().optional(),
  isActive: z.boolean().optional(),
  shopId: z.string().optional().nullable(),
});

export async function GET() {
  const user = await getCurrentUserFromCookie();
  if (!user) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });

  const workflows = await prisma.automationWorkflow.findMany({
    where: { userId: user.userId },
    orderBy: { updatedAt: "desc" },
  });
  return NextResponse.json({ workflows });
}

export async function POST(request: Request) {
  const user = await getCurrentUserFromCookie();
  if (!user) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });

  const parsed = schema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Données invalides" }, { status: 400 });
  }

  const workflow = await prisma.automationWorkflow.create({
    data: { ...parsed.data, userId: user.userId, shopId: parsed.data.shopId ?? null },
  });
  return NextResponse.json({ workflow }, { status: 201 });
}
