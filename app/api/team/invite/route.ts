import { NextResponse } from "next/server";
import { z } from "zod";
import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import { getCurrentUserFromCookie } from "@/lib/current-user";
import { getAccountOwnerId, isPermissionDenied, requirePermission } from "@/lib/account";
import { isEmailConfigured, sendEmail, teamInviteEmailHtml } from "@/lib/email";

const schema = z.object({
  email: z.string().email(),
  name: z.string().optional(),
  role: z.enum(["agent", "manager"]).default("agent"),
  permissions: z.string().optional(),
});

export async function GET() {
  const user = await getCurrentUserFromCookie();
  if (!user) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });

  try {
    await requirePermission(user.userId, "team");
  } catch (error) {
    if (isPermissionDenied(error)) {
      return NextResponse.json({ error: "Permission équipe requise" }, { status: 403 });
    }
    throw error;
  }

  const ownerId = await getAccountOwnerId(user.userId);
  const members = await prisma.teamMember.findMany({
    where: { ownerId },
    orderBy: { invitedAt: "desc" },
    include: {
      user: { select: { id: true, name: true, email: true, lastLoginAt: true } },
    },
  });

  return NextResponse.json({ members, ownerId });
}

export async function POST(request: Request) {
  const user = await getCurrentUserFromCookie();
  if (!user) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });

  try {
    await requirePermission(user.userId, "team");
  } catch (error) {
    if (isPermissionDenied(error)) {
      return NextResponse.json({ error: "Permission équipe requise" }, { status: 403 });
    }
    throw error;
  }

  const ownerId = await getAccountOwnerId(user.userId);
  if (ownerId !== user.userId) {
    return NextResponse.json(
      { error: "Seul le propriétaire peut inviter des membres" },
      { status: 403 }
    );
  }

  const parsed = schema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Email invalide" }, { status: 400 });
  }

  const email = parsed.data.email.trim().toLowerCase();
  const existingUser = await prisma.user.findUnique({ where: { email } });

  const inviteToken = crypto.randomBytes(24).toString("hex");
  const permissions =
    parsed.data.permissions ??
    (parsed.data.role === "manager"
      ? "messages,contacts,campaigns,automation,settings"
      : "messages,contacts");

  const member = await prisma.teamMember.upsert({
    where: { ownerId_email: { ownerId, email } },
    create: {
      ownerId,
      email,
      name: parsed.data.name?.trim() || null,
      role: parsed.data.role,
      permissions,
      inviteToken,
      status: existingUser ? "active" : "pending",
      userId: existingUser?.id ?? null,
      joinedAt: existingUser ? new Date() : null,
    },
    update: {
      name: parsed.data.name?.trim() || undefined,
      role: parsed.data.role,
      permissions,
      inviteToken,
      status: existingUser ? "active" : "pending",
      userId: existingUser?.id ?? undefined,
    },
  });

  const baseUrl = process.env.APP_BASE_URL ?? "http://localhost:3000";
  const inviteUrl = `${baseUrl}/register?invite=${inviteToken}`;

  let emailSent = false;
  if (isEmailConfigured()) {
    const sent = await sendEmail({
      to: email,
      subject: "Invitation à rejoindre une équipe Michevox",
      html: teamInviteEmailHtml(inviteUrl, user.email),
      text: `Vous êtes invité sur Michevox. Créez votre compte : ${inviteUrl}`,
    });
    emailSent = sent.ok;
  }

  return NextResponse.json({ member, inviteUrl, emailSent }, { status: 201 });
}
