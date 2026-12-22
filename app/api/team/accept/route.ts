import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUserFromCookie } from "@/lib/current-user";

const schema = z.object({
  inviteToken: z.string().min(10),
});

export async function POST(request: Request) {
  const user = await getCurrentUserFromCookie();
  if (!user) {
    return NextResponse.json(
      { error: "Connectez-vous pour accepter l'invitation" },
      { status: 401 }
    );
  }

  const parsed = schema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Token invalide" }, { status: 400 });
  }

  const invite = await prisma.teamMember.findUnique({
    where: { inviteToken: parsed.data.inviteToken },
  });

  if (!invite || invite.status === "revoked") {
    return NextResponse.json({ error: "Invitation introuvable" }, { status: 404 });
  }

  if (invite.email.toLowerCase() !== user.email.toLowerCase()) {
    return NextResponse.json(
      { error: "Cette invitation est destinée à un autre email" },
      { status: 403 }
    );
  }

  await prisma.teamMember.update({
    where: { id: invite.id },
    data: {
      userId: user.userId,
      status: "active",
      joinedAt: new Date(),
    },
  });

  await prisma.user.update({
    where: { id: user.userId },
    data: { role: invite.role },
  });

  return NextResponse.json({ ok: true, ownerId: invite.ownerId });
}
