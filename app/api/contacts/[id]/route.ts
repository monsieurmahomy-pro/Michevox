import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUserFromCookie } from "@/lib/current-user";
import { getAccountOwnerId } from "@/lib/account";

const updateContactSchema = z.object({
  name: z.string().min(2).optional(),
  phone: z.string().min(6).optional(),
  email: z.string().email().optional().or(z.literal("")),
  group: z.string().max(80).optional().or(z.literal("")),
  tags: z.string().optional(),
  source: z.string().optional(),
  stage: z.string().optional(),
  score: z.number().optional(),
  notes: z.string().optional().or(z.literal("")),
  company: z.string().optional().or(z.literal("")),
  city: z.string().optional().or(z.literal("")),
  country: z.string().optional().or(z.literal("")),
});

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } }
) {
  const currentUser = await getCurrentUserFromCookie();
  if (!currentUser) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  const ownerId = await getAccountOwnerId(currentUser.userId);

  try {
    const body = await request.json();
    const parsed = updateContactSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Données invalides" }, { status: 400 });
    }

    const existing = await prisma.contact.findFirst({
      where: { id: params.id, userId: ownerId },
    });
    if (!existing) {
      return NextResponse.json({ error: "Contact introuvable" }, { status: 404 });
    }

    const data: Record<string, unknown> = { lastContact: new Date() };
    const d = parsed.data;

    if (d.name !== undefined) data.name = d.name.trim();
    if (d.phone !== undefined) data.phone = d.phone.trim();
    if (d.email !== undefined) data.email = d.email.trim() || null;
    if (d.group !== undefined) data.group = d.group.trim() || null;
    if (d.tags !== undefined) data.tags = d.tags;
    if (d.source !== undefined) data.source = d.source;
    if (d.stage !== undefined) data.stage = d.stage;
    if (d.score !== undefined) data.score = d.score;
    if (d.notes !== undefined) data.notes = d.notes.trim() || null;
    if (d.company !== undefined) data.company = d.company.trim() || null;
    if (d.city !== undefined) data.city = d.city.trim() || null;
    if (d.country !== undefined) data.country = d.country.trim() || null;

    const contact = await prisma.contact.update({
      where: { id: params.id },
      data,
      include: {
        _count: { select: { contactNotes: true, schedules: true } },
      },
    });

    return NextResponse.json({ contact });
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

  const ownerId = await getAccountOwnerId(currentUser.userId);

  const existing = await prisma.contact.findFirst({
    where: { id: params.id, userId: ownerId },
  });
  if (!existing) {
    return NextResponse.json({ error: "Contact introuvable" }, { status: 404 });
  }

  await prisma.contact.delete({ where: { id: params.id } });
  return NextResponse.json({ success: true });
}
