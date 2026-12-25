import { getCurrentUserFromCookie } from "@/lib/current-user";
import { prisma } from "@/lib/prisma";
import {
  hasPlatformPermission,
  isSuperPlatformAdmin,
  type PlatformAdminPermission,
} from "@/lib/platform-admin";

export type PlatformAdminSession = {
  userId: string;
  email: string;
  role: "admin";
  name: string;
  adminPermissions: string | null;
  isSuperAdmin: boolean;
};

export async function requirePlatformAdmin(permission?: PlatformAdminPermission) {
  const session = await getCurrentUserFromCookie();
  if (!session || session.role !== "admin") {
    return {
      user: null as PlatformAdminSession | null,
      error: "Accès réservé aux administrateurs Michevox" as const,
    };
  }

  const dbUser = await prisma.user.findUnique({
    where: { id: session.userId },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      isActive: true,
      adminPermissions: true,
    },
  });

  if (!dbUser?.isActive || dbUser.role !== "admin") {
    return {
      user: null as PlatformAdminSession | null,
      error: "Accès réservé aux administrateurs Michevox" as const,
    };
  }

  if (permission && !hasPlatformPermission(dbUser.adminPermissions, permission)) {
    return {
      user: null as PlatformAdminSession | null,
      error: "Permission insuffisante pour cette action" as const,
    };
  }

  return {
    user: {
      userId: dbUser.id,
      email: dbUser.email,
      role: "admin" as const,
      name: dbUser.name,
      adminPermissions: dbUser.adminPermissions,
      isSuperAdmin: isSuperPlatformAdmin(dbUser.adminPermissions),
    },
    error: null,
  };
}
