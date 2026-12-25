import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { setAuthCookie, signAuthToken } from "@/lib/auth";
import { ensureUserOnFreeAccess } from "@/lib/subscription";
import { getRequestIp, isHoneypotFilled, rateLimit } from "@/lib/rate-limit";

const loginSchema = z.object({
  email: z.string().email("Email invalide"),
  password: z.string().min(1, "Mot de passe requis"),
  company_url: z.string().optional(),
});

export async function POST(request: Request) {
  try {
    const limited = rateLimit(`login:${getRequestIp(request)}`, 12, 15 * 60 * 1000);
    if (!limited.ok) {
      return NextResponse.json(
        { error: "Trop de tentatives. Réessayez plus tard." },
        { status: 429 }
      );
    }
    const body = await request.json();
    if (isHoneypotFilled(body?.company_url)) {
      return NextResponse.json({ error: "Identifiants incorrects" }, { status: 401 });
    }
    const parsed = loginSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Données invalides" },
        { status: 400 }
      );
    }

    const { email, password } = parsed.data;

    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase() },
    });

    if (!user) {
      return NextResponse.json({ error: "Email ou mot de passe incorrect" }, { status: 401 });
    }

    if (!user.isActive) {
      return NextResponse.json(
        { error: "Compte désactivé. Contactez l'administration Michevox." },
        { status: 403 }
      );
    }

    const validPassword = await bcrypt.compare(password, user.passwordHash);
    if (!validPassword) {
      return NextResponse.json({ error: "Email ou mot de passe incorrect" }, { status: 401 });
    }

    if (user.role === "customer") {
      return NextResponse.json(
        { error: "Compte client : connectez-vous depuis la vitrine de la boutique." },
        { status: 403 }
      );
    }

    await ensureUserOnFreeAccess(user.id);

    const token = signAuthToken({
      userId: user.id,
      email: user.email,
      role: user.role,
    });

    await setAuthCookie(token);

    return NextResponse.json({
      message: "Connexion réussie",
      user: { id: user.id, name: user.name, email: user.email, role: user.role },
    });
  } catch {
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
