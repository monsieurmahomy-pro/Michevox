import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUserFromCookie } from "@/lib/current-user";
import { getAccountOwnerId } from "@/lib/account";

const contactSchema = z.object({
  name: z.string().min(2, "Le nom doit contenir au moins 2 caractères"),
  phone: z.string().min(6, "Le numéro de téléphone est invalide"),
  email: z.string().email("Email invalide").optional().or(z.literal("")),
  group: z.string().max(80).optional().or(z.literal("")),
  tags: z.string().optional().or(z.literal("")),
  source: z.string().optional(),
  stage: z.string().optional(),
  score: z.number().optional(),
  notes: z.string().optional().or(z.literal("")),
  company: z.string().optional().or(z.literal("")),
  city: z.string().optional().or(z.literal("")),
  country: z.string().optional().or(z.literal("")),
});

export async function GET(request: Request) {
  const currentUser = await getCurrentUserFromCookie();
  if (!currentUser) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  const ownerId = await getAccountOwnerId(currentUser.userId);
  const { searchParams } = new URL(request.url);
  const page = Math.max(Number(searchParams.get("page") ?? 1) || 1, 1);
  const limit = Math.min(Math.max(Number(searchParams.get("limit") ?? 100) || 100, 1), 200);
  const skip = (page - 1) * limit;
  const shopId = searchParams.get("shopId") ?? undefined;
  const source = searchParams.get("source") ?? undefined;

  const where = {
    userId: ownerId,
    ...(shopId ? { shopId } : {}),
    ...(source ? { source } : {}),
  };
  const [contacts, total] = await Promise.all([
    prisma.contact.findMany({
      where,
      orderBy: { updatedAt: "desc" },
      skip,
      take: limit,
      include: {
        _count: { select: { contactNotes: true, schedules: true } },
      },
    }),
    prisma.contact.count({ where }),
  ]);

  return NextResponse.json({
    contacts,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  });
}

export async function POST(request: Request) {
  const currentUser = await getCurrentUserFromCookie();
  if (!currentUser) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  const ownerId = await getAccountOwnerId(currentUser.userId);

  try {
    const body = await request.json();
    const parsed = contactSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Données invalides" },
        { status: 400 }
      );
    }

    const contact = await prisma.contact.create({
      data: {
        name: parsed.data.name.trim(),
        phone: parsed.data.phone.trim(),
        email: parsed.data.email?.trim() || null,
        group: parsed.data.group?.trim() || null,
        tags: parsed.data.tags?.trim() || "",
        source: parsed.data.source ?? "manual",
        stage: parsed.data.stage ?? "new",
        score: parsed.data.score ?? 0,
        notes: parsed.data.notes?.trim() || null,
        company: parsed.data.company?.trim() || null,
        city: parsed.data.city?.trim() || null,
        country: parsed.data.country?.trim() || null,
        userId: ownerId,
      },
      include: {
        _count: { select: { contactNotes: true, schedules: true } },
      },
    });

    const { runAutomations } = await import("@/lib/automation-engine");
    void runAutomations({
      type: "new_contact",
      userId: ownerId,
      contactId: contact.id,
      shopId: null,
    });

    return NextResponse.json({ contact }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
