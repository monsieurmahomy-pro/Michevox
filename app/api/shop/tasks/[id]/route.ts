import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUserFromCookie } from "@/lib/current-user";
import { getAccountOwnerId } from "@/lib/account";

const patchSchema = z.object({
  status: z.enum(["todo", "in_progress", "done", "cancelled"]).optional(),
  title: z.string().min(2).optional(),
  description: z.string().optional(),
});

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } }
) {
  const currentUser = await getCurrentUserFromCookie();
  if (!currentUser) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });

  const ownerId = await getAccountOwnerId(currentUser.userId);
  const body = await request.json();
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Données invalides" }, { status: 400 });
  }

  const existing = await prisma.shopTask.findFirst({
    where: { id: params.id, createdByUserId: ownerId },
  });
  if (!existing) return NextResponse.json({ error: "Tâche introuvable" }, { status: 404 });

  const task = await prisma.shopTask.update({
    where: { id: params.id },
    data: {
      ...(parsed.data.status ? { status: parsed.data.status } : {}),
      ...(parsed.data.title ? { title: parsed.data.title.trim() } : {}),
      ...(parsed.data.description !== undefined
        ? { description: parsed.data.description?.trim() || null }
        : {}),
    },
  });

  return NextResponse.json({ task });
}
