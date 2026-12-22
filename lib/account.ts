import { prisma } from "@/lib/prisma";

/** ID du propriétaire du compte (owner ou agent rattaché). */
export async function getAccountOwnerId(userId: string): Promise<string> {
  const membership = await prisma.teamMember.findFirst({
    where: { userId, status: "active" },
    select: { ownerId: true },
  });
  return membership?.ownerId ?? userId;
}

export async function getAccountPermissions(userId: string): Promise<string[]> {
  const membership = await prisma.teamMember.findFirst({
    where: { userId, status: "active" },
    select: { permissions: true, role: true },
  });
  if (!membership) return ["all"];
  if (membership.role === "manager") return ["all"];
  return membership.permissions.split(",").map((p) => p.trim()).filter(Boolean);
}

export function hasPermission(perms: string[], key: string) {
  return perms.includes("all") || perms.includes(key);
}

export async function requirePermission(userId: string, key: string): Promise<void> {
  const permissions = await getAccountPermissions(userId);
  if (!hasPermission(permissions, key)) {
    throw new Error("permission_denied");
  }
}

export function isPermissionDenied(error: unknown) {
  return error instanceof Error && error.message === "permission_denied";
}
