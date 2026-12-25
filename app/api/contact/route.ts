import { NextResponse } from "next/server";
import { z } from "zod";
import { notifyPlatformAdmins } from "@/lib/notifications";
import { getRequestIp, isHoneypotFilled, rateLimit } from "@/lib/rate-limit";

const schema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(200),
  message: z.string().trim().min(10).max(4000),
  company_url: z.string().optional(),
});

export async function POST(request: Request) {
  const ip = getRequestIp(request);
  const limited = rateLimit(`contact:${ip}`, 5, 15 * 60 * 1000);
  if (!limited.ok) {
    return NextResponse.json(
      { error: "Trop de messages. Réessayez dans quelques minutes." },
      { status: 429, headers: { "Retry-After": String(limited.retryAfter) } }
    );
  }

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Données invalides" },
      { status: 400 }
    );
  }

  if (isHoneypotFilled(parsed.data.company_url)) {
    return NextResponse.json({ ok: true });
  }

  await notifyPlatformAdmins({
    type: "contact",
    title: `Contact : ${parsed.data.name}`,
    body: `${parsed.data.email}\n\n${parsed.data.message}`,
    href: "/kp-admin",
    metadata: { email: parsed.data.email },
  });

  return NextResponse.json({ ok: true });
}
