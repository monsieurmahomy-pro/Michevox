import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requirePlatformAdmin } from "@/lib/admin-auth";
import {
  PLATFORM_ADMIN_PERMISSIONS,
  serializeAdminPermissions,
} from "@/lib/platform-admin";
import { getRequestIp, rateLimit } from "@/lib/rate-limit";

const createSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().email(),
  password: z.string().min(8).max(100),
  fullAccess: z.boolean().optional(),
  permissions: z
    .array(z.enum(PLATFORM_ADMIN_PERMISSIONS as unknown as [string, ...string[]]))
    .optional(),
});

export async function GET() {
  const { user, error } = await requirePlatformAdmin("staff");
  if (!user) return NextResponse.json({ error }, { status: 403 });

  const staff = await prisma.user.findMany({
    where: { role: "admin" },
    orderBy: { createdAt: "asc" },
    select: {
      id: true,
      name: true,
      email: true,
      isActive: true,
      adminPermissions: true,
      lastLoginAt: true,
      createdAt: true,
    },
  });

  return NextResponse.json({
    staff: staff.map((s) => ({
      ...s,
      lastLoginAt: s.lastLoginAt?.toISOString() ?? null,
      createdAt: s.createdAt.toISOString(),
      isSuperAdmin: !s.adminPermissions || s.adminPermissions === "all",
    })),
    currentUserId: user.userId,
    currentIsSuperAdmin: user.isSuperAdmin,
  });
}

export async function POST(request: Request) {
  const { user, error } = await requirePlatformAdmin("staff");
  if (!user) return NextResponse.json({ error }, { status: 403 });
  if (!user.isSuperAdmin) {
    return NextResponse.json(
      { error: "Seul un super-administrateur peut créer des comptes staff." },
      { status: 403 }
    );
  }

  const limited = rateLimit(`admin-staff:${getRequestIp(request)}`, 8, 15 * 60 * 1000);
  if (!limited.ok) {
    return NextResponse.json({ error: "Trop de créations. Réessayez plus tard." }, { status: 429 });
  }

  const parsed = createSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Données invalides" }, { status: 400 });
  }

  const email = parsed.data.email.trim().toLowerCase();
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return NextResponse.json({ error: "Cet email est déjà utilisé" }, { status: 409 });
  }

  const adminPermissions = serializeAdminPermissions(
    parsed.data.permissions ?? [],
    Boolean(parsed.data.fullAccess)
  );
  const passwordHash = await bcrypt.hash(parsed.data.password, 12);

  const created = await prisma.user.create({
    data: {
      name: parsed.data.name.trim(),
      email,
      passwordHash,
      role: "admin",
      adminPermissions,
      subscriptionPlan: "free",
    },
    select: {
      id: true,
      name: true,
      email: true,
      isActive: true,
      adminPermissions: true,
      createdAt: true,
    },
  });

  return NextResponse.json({ staff: created }, { status: 201 });
}
