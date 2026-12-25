import { NextResponse } from "next/server";
import { z } from "zod";
import { createPasswordResetForEmail } from "@/lib/password-reset";
import { getRequestIp, isHoneypotFilled, rateLimit } from "@/lib/rate-limit";
import { isEmailConfigured, resetPasswordEmailHtml, sendEmail } from "@/lib/email";

const schema = z.object({
  email: z.string().email(),
  company_url: z.string().optional(),
});

export async function POST(request: Request) {
  const limited = rateLimit(`forgot:${getRequestIp(request)}`, 5, 15 * 60 * 1000);
  if (!limited.ok) {
    return NextResponse.json(
      { error: "Trop de demandes. Réessayez plus tard." },
      { status: 429 }
    );
  }
  const body = await request.json().catch(() => null);
  if (isHoneypotFilled(body?.company_url)) {
    return NextResponse.json({
      ok: true,
      message: "Si un compte existe avec cet email, un lien de réinitialisation a été généré.",
    });
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Email invalide" }, { status: 400 });
  }

  const { resetUrl } = await createPasswordResetForEmail(parsed.data.email);

  if (resetUrl && isEmailConfigured()) {
    await sendEmail({
      to: parsed.data.email,
      subject: "Réinitialisez votre mot de passe Michevox",
      html: resetPasswordEmailHtml(resetUrl),
      text: `Réinitialisez votre mot de passe : ${resetUrl}`,
    });
  }

  const response: Record<string, unknown> = {
    ok: true,
    message:
      "Si un compte existe avec cet email, un lien de réinitialisation a été envoyé.",
  };

  if (process.env.NODE_ENV !== "production" && resetUrl) {
    response.devResetUrl = resetUrl;
  }

  return NextResponse.json(response);
}
