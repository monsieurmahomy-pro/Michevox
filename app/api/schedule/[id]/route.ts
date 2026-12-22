import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUserFromCookie } from "@/lib/current-user";

const updateScheduleSchema = z.object({
  title: z.string().min(2).optional(),
  message: z.string().min(3).optional(),
  scheduledAt: z.string().optional(),
  status: z.enum(["scheduled", "paused", "sent", "cancelled", "failed"]).optional(),
  contactId: z.string().optional().or(z.literal("")),
});

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } }
) {
  const currentUser = await getCurrentUserFromCookie();
  if (!currentUser) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = updateScheduleSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Données invalides" }, { status: 400 });
    }

    const existing = await prisma.scheduledMessage.findFirst({
      where: { id: params.id, userId: currentUser.userId },
    });
    if (!existing) {
      return NextResponse.json(
        { error: "Message planifié introuvable" },
        { status: 404 }
      );
    }

    if (parsed.data.contactId) {
      const contact = await prisma.contact.findFirst({
        where: { id: parsed.data.contactId, userId: currentUser.userId },
      });
      if (!contact) {
        return NextResponse.json({ error: "Contact introuvable" }, { status: 404 });
      }
    }

    let parsedDate: Date | undefined;
    if (parsed.data.scheduledAt) {
      parsedDate = new Date(parsed.data.scheduledAt);
      if (Number.isNaN(parsedDate.getTime())) {
        return NextResponse.json({ error: "Date invalide" }, { status: 400 });
      }
    }

    const schedule = await prisma.scheduledMessage.update({
      where: { id: params.id },
      data: {
        title: parsed.data.title?.trim(),
        message: parsed.data.message?.trim(),
        status: parsed.data.status,
        scheduledAt: parsedDate,
        failureReason:
          parsed.data.status && parsed.data.status !== "failed" ? null : undefined,
        contactId:
          parsed.data.contactId === undefined
            ? undefined
            : parsed.data.contactId || null,
      },
      include: {
        contact: {
          select: { id: true, name: true, phone: true },
        },
      },
    });

    return NextResponse.json({ schedule });
  } catch {
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: { id: string } }
) {
  const currentUser = await getCurrentUserFromCookie();
  if (!currentUser) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  const existing = await prisma.scheduledMessage.findFirst({
    where: { id: params.id, userId: currentUser.userId },
  });
  if (!existing) {
    return NextResponse.json(
      { error: "Message planifié introuvable" },
      { status: 404 }
    );
  }

  await prisma.scheduledMessage.delete({ where: { id: params.id } });
  return NextResponse.json({ success: true });
}
