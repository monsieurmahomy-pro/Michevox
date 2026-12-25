import { NextResponse } from "next/server";
import { z } from "zod";
import { notifyPlatformAdmins } from "@/lib/notifications";
import { getRequestIp, isHoneypotFilled, rateLimit } from "@/lib/rate-limit";
import { contactAckEmailHtml, emailLayout, escapeHtml, isEmailConfigured, sendEmail } from "@/lib/email";
import { prisma } from "@/lib/prisma";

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

  if (isEmailConfigured()) {
    const adminEmails = (
      await prisma.user.findMany({
        where: { role: "admin", isActive: true },
        select: { email: true },
      })
    )
      .map((a) => a.email)
      .filter(Boolean);

    const inbox = process.env.CONTACT_INBOX?.trim();
    const recipients = inbox ? [inbox, ...adminEmails] : adminEmails;

    if (recipients.length > 0) {
      await sendEmail({
        to: Array.from(new Set(recipients)),
        subject: `Contact Michevox — ${parsed.data.name}`,
        html: emailLayout(
          `Message de ${parsed.data.name}`,
          `<p style="margin:0 0 8px;">Email : ${escapeHtml(parsed.data.email)}</p>
           <p style="margin:0;white-space:pre-wrap;">${escapeHtml(parsed.data.message)}</p>`
        ),
        text: `${parsed.data.name} <${parsed.data.email}>\n\n${parsed.data.message}`,
      });
    }

    await sendEmail({
      to: parsed.data.email,
      subject: "Nous avons bien reçu votre message — Michevox",
      html: contactAckEmailHtml(parsed.data.name),
    });
  }

  return NextResponse.json({ ok: true });
}
