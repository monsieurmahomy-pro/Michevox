import { NextResponse } from "next/server";
import { z } from "zod";
import { setAuthCookie, signAuthToken } from "@/lib/auth";
import { loginShopCustomer } from "@/lib/shop-customer-service";
import { getRequestIp, rateLimit } from "@/lib/rate-limit";

const schema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export async function POST(
  request: Request,
  { params }: { params: { slug: string } }
) {
  const limited = rateLimit(
    `shop-login:${params.slug}:${getRequestIp(request)}`,
    8,
    15 * 60 * 1000
  );
  if (!limited.ok) {
    return NextResponse.json(
      { error: "Trop de tentatives. Réessayez plus tard." },
      { status: 429, headers: { "Retry-After": String(limited.retryAfter) } }
    );
  }

  try {
    const body = await request.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Données invalides" }, { status: 400 });
    }

    const { user } = await loginShopCustomer({
      shopSlug: params.slug,
      ...parsed.data,
    });

    const token = signAuthToken({
      userId: user.id,
      email: user.email,
      role: user.role,
    });
    await setAuthCookie(token);

    return NextResponse.json({
      message: "Connexion réussie",
      user: { id: user.id, name: user.name, email: user.email, phone: user.phone, role: user.role },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Erreur serveur";
    return NextResponse.json({ error: message }, { status: 401 });
  }
}
