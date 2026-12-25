import { NextResponse } from "next/server";
import { z } from "zod";
import { setAuthCookie, signAuthToken } from "@/lib/auth";
import { registerShopCustomer } from "@/lib/shop-customer-service";
import { getRequestIp, rateLimit } from "@/lib/rate-limit";

const schema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  phone: z.string().min(6),
  password: z.string().min(8),
  city: z.string().optional(),
});

export async function POST(
  request: Request,
  { params }: { params: { slug: string } }
) {
  const limited = rateLimit(
    `shop-register:${params.slug}:${getRequestIp(request)}`,
    5,
    15 * 60 * 1000
  );
  if (!limited.ok) {
    return NextResponse.json(
      { error: "Trop d'inscriptions depuis cette adresse. Réessayez plus tard." },
      { status: 429, headers: { "Retry-After": String(limited.retryAfter) } }
    );
  }

  try {
    const body = await request.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Données invalides" }, { status: 400 });
    }

    const { user } = await registerShopCustomer({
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
      message: "Compte client créé",
      user: { id: user.id, name: user.name, email: user.email, role: user.role },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Erreur serveur";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
