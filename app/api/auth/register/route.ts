import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { setAuthCookie, signAuthToken } from "@/lib/auth";

const registerSchema = z.object({
  name: z.string().min(2, "Le nom doit contenir au moins 2 caractères"),
  email: z.string().email("Email invalide"),
  password: z.string().min(8, "Le mot de passe doit contenir au moins 8 caractères"),
  inviteToken: z.string().optional(),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = registerSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Données invalides" },
        { status: 400 }
      );
    }

    const { name, email, password, inviteToken } = parsed.data;

    const existingUser = await prisma.user.findUnique({
      where: { email: email.toLowerCase() },
    });

    if (existingUser) {
      return NextResponse.json({ error: "Cet email est déjà utilisé" }, { status: 409 });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    let role = "user";
    if (inviteToken) {
      const invite = await prisma.teamMember.findUnique({
        where: { inviteToken },
      });
      if (
        !invite ||
        invite.status === "revoked" ||
        invite.email.toLowerCase() !== email.toLowerCase()
      ) {
        return NextResponse.json(
          { error: "Invitation invalide ou expirée" },
          { status: 400 }
        );
      }
      role = invite.role;
    }

    const user = await prisma.user.create({
      data: {
        name,
        email: email.toLowerCase(),
        passwordHash,
        role,
        subscriptionPlan: "free",
      },
    });

    if (inviteToken) {
      await prisma.teamMember.update({
        where: { inviteToken },
        data: {
          userId: user.id,
          status: "active",
          joinedAt: new Date(),
        },
      });
    }

    const token = signAuthToken({
      userId: user.id,
      email: user.email,
      role: user.role,
    });

    await setAuthCookie(token);

    return NextResponse.json({
      message: "Compte créé avec succès",
      user: { id: user.id, name: user.name, email: user.email, role: user.role },
    });
  } catch {
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
