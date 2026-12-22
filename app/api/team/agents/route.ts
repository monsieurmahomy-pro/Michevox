import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUserFromCookie } from "@/lib/current-user";
import { getAccountOwnerId, isPermissionDenied, requirePermission } from "@/lib/account";

/** Agents du compte (propriétaire + membres actifs). */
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

  const owner = await prisma.user.findUnique({
    where: { id: ownerId },
    select: { id: true, name: true, email: true, role: true },
  });

  const members = await prisma.teamMember.findMany({
    where: { ownerId, status: "active", userId: { not: null } },
    include: {
      user: { select: { id: true, name: true, email: true, role: true } },
    },
  });

  const agents = [
    ...(owner ? [{ id: owner.id, name: owner.name, email: owner.email, role: owner.role }] : []),
    ...members
      .filter((m) => m.user && m.user.id !== ownerId)
      .map((m) => ({
        id: m.user!.id,
        name: m.user!.name,
        email: m.user!.email,
        role: m.role,
      })),
  ];

  return NextResponse.json({ agents });
}
