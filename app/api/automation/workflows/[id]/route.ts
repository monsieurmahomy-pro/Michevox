import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUserFromCookie } from "@/lib/current-user";

const patchSchema = z.object({
  name: z.string().min(1).optional(),
  description: z.string().optional().nullable(),
  trigger: z
    .enum(["new_contact", "stage_change", "tag_added", "message_received"])
    .optional(),
  triggerConfig: z.string().optional(),
  actions: z.string().optional(),
  visualLayout: z.string().optional().nullable(),
  isActive: z.boolean().optional(),
  shopId: z.string().optional().nullable(),
});

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } }
) {
  const user = await getCurrentUserFromCookie();
  if (!user) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });

  const existing = await prisma.automationWorkflow.findFirst({
    where: { id: params.id, userId: user.userId },
  });
  if (!existing) {
    return NextResponse.json({ error: "Workflow introuvable" }, { status: 404 });
  }

  const parsed = patchSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Données invalides" }, { status: 400 });
  }

  const workflow = await prisma.automationWorkflow.update({
    where: { id: params.id },
    data: parsed.data,
  });
  return NextResponse.json({ workflow });
}

export async function DELETE(
  _request: Request,
  { params }: { params: { id: string } }
) {
  const user = await getCurrentUserFromCookie();
  if (!user) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });

  const existing = await prisma.automationWorkflow.findFirst({
    where: { id: params.id, userId: user.userId },
  });
  if (!existing) {
    return NextResponse.json({ error: "Workflow introuvable" }, { status: 404 });
  }

  await prisma.automationWorkflow.delete({ where: { id: params.id } });
  return NextResponse.json({ ok: true });
}
