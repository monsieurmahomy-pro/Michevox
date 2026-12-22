import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUserFromCookie } from "@/lib/current-user";

const createScheduleSchema = z.object({
  title: z.string().min(2, "Le titre est requis"),
  message: z.string().min(3, "Le message est requis"),
  scheduledAt: z.string().min(1, "Date de planification requise"),
  contactId: z.string().optional().or(z.literal("")),
});

export async function GET() {
  const currentUser = await getCurrentUserFromCookie();
  if (!currentUser) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  const schedules = await prisma.scheduledMessage.findMany({
    where: { userId: currentUser.userId },
    include: {
      contact: {
        select: { id: true, name: true, phone: true },
      },
    },
    orderBy: { scheduledAt: "asc" },
  });

  return NextResponse.json({ schedules });
}

export async function POST(request: Request) {
  const currentUser = await getCurrentUserFromCookie();
  if (!currentUser) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = createScheduleSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Données invalides" },
        { status: 400 }
      );
    }

    const scheduledAt = new Date(parsed.data.scheduledAt);
    if (Number.isNaN(scheduledAt.getTime())) {
      return NextResponse.json({ error: "Date invalide" }, { status: 400 });
    }

    if (parsed.data.contactId) {
      const contact = await prisma.contact.findFirst({
        where: { id: parsed.data.contactId, userId: currentUser.userId },
      });
      if (!contact) {
        return NextResponse.json({ error: "Contact introuvable" }, { status: 404 });
      }
    }

    const schedule = await prisma.scheduledMessage.create({
      data: {
        title: parsed.data.title.trim(),
        message: parsed.data.message.trim(),
        scheduledAt,
        contactId: parsed.data.contactId || null,
        userId: currentUser.userId,
      },
      include: {
        contact: {
          select: { id: true, name: true, phone: true },
        },
      },
    });

    return NextResponse.json({ schedule }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
