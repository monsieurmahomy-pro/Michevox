import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requirePlatformAdmin } from "@/lib/admin-auth";
import {
  PLATFORM_ADMIN_PERMISSIONS,
  isSuperPlatformAdmin,
  serializeAdminPermissions,
} from "@/lib/platform-admin";

const patchSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  isActive: z.boolean().optional(),
  fullAccess: z.boolean().optional(),
  permissions: z
    .array(z.enum(PLATFORM_ADMIN_PERMISSIONS as unknown as [string, ...string[]]))
    .optional(),
});

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } }
) {
  const { user, error } = await requirePlatformAdmin("staff");
  if (!user) return NextResponse.json({ error }, { status: 403 });
  if (!user.isSuperAdmin) {
    return NextResponse.json(
      { error: "Seul un super-administrateur peut modifier l'équipe." },
      { status: 403 }
    );
  }

  const target = await prisma.user.findUnique({
    where: { id: params.id },
    select: { id: true, role: true, adminPermissions: true, isActive: true },
  });
  if (!target || target.role !== "admin") {
    return NextResponse.json({ error: "Compte introuvable" }, { status: 404 });
  }

  const parsed = patchSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Données invalides" }, { status: 400 });
  }

  if (target.id === user.userId && parsed.data.isActive === false) {
    return NextResponse.json(
      { error: "Vous ne pouvez pas désactiver votre propre compte." },
      { status: 400 }
    );
  }

  const nextFull =
    parsed.data.fullAccess !== undefined
      ? parsed.data.fullAccess
      : isSuperPlatformAdmin(target.adminPermissions);
  const nextPerms =
    parsed.data.permissions !== undefined || parsed.data.fullAccess !== undefined
      ? serializeAdminPermissions(parsed.data.permissions ?? [], nextFull)
      : undefined;

  if (
    target.id === user.userId &&
    nextPerms &&
    nextPerms !== "all" &&
    isSuperPlatformAdmin(target.adminPermissions)
  ) {
    const otherSuper = await prisma.user.count({
      where: {
        role: "admin",
        isActive: true,
        id: { not: target.id },
        OR: [{ adminPermissions: null }, { adminPermissions: "all" }],
      },
    });
    if (otherSuper === 0) {
      return NextResponse.json(
        { error: "Conservez au moins un super-administrateur." },
        { status: 400 }
      );
    }
  }

  const updated = await prisma.user.update({
    where: { id: target.id },
    data: {
      ...(parsed.data.name ? { name: parsed.data.name } : {}),
      ...(parsed.data.isActive !== undefined ? { isActive: parsed.data.isActive } : {}),
      ...(nextPerms !== undefined ? { adminPermissions: nextPerms } : {}),
    },
    select: {
      id: true,
      name: true,
      email: true,
      isActive: true,
      adminPermissions: true,
    },
  });

  return NextResponse.json({ staff: updated });
}
