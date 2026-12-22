import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  const token = new URL(request.url).searchParams.get("token");
  if (!token) {
    return NextResponse.json({ error: "Token requis" }, { status: 400 });
  }

  const invite = await prisma.teamMember.findUnique({
    where: { inviteToken: token },
    select: {
      email: true,
      name: true,
      role: true,
      status: true,
      owner: { select: { name: true } },
    },
  });

  if (!invite || invite.status === "revoked") {
    return NextResponse.json({ error: "Invitation introuvable" }, { status: 404 });
  }

  return NextResponse.json({
    email: invite.email,
    name: invite.name,
    role: invite.role,
    ownerName: invite.owner.name,
    status: invite.status,
  });
}
