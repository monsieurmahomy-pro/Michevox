import { NextResponse } from "next/server";
import { z } from "zod";
import { createPasswordResetForEmail } from "@/lib/password-reset";

const schema = z.object({
  email: z.string().email(),
});

export async function POST(request: Request) {
  const parsed = schema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Email invalide" }, { status: 400 });
  }

  const { resetUrl } = await createPasswordResetForEmail(parsed.data.email);

  const response: Record<string, unknown> = {
    ok: true,
    message:
      "Si un compte existe avec cet email, un lien de réinitialisation a été généré.",
  };

  if (process.env.NODE_ENV !== "production" && resetUrl) {
    response.devResetUrl = resetUrl;
  }

  return NextResponse.json(response);
}
