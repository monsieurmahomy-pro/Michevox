import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePlatformAdmin } from "@/lib/admin-auth";

export async function DELETE(
  _request: Request,
  { params }: { params: { id: string } }
) {
  const { user, error } = await requirePlatformAdmin("customers");
  if (!user) return NextResponse.json({ error }, { status: 403 });

  const membership = await prisma.shopCustomer.findUnique({
    where: { id: params.id },
    include: { user: { select: { id: true, role: true } } },
  });
  if (!membership) {
    return NextResponse.json({ error: "Client introuvable" }, { status: 404 });
  }

  await prisma.shopCustomer.delete({ where: { id: membership.id } });

  const remaining = await prisma.shopCustomer.count({
    where: { userId: membership.userId },
  });

  let accountDeactivated = false;
  if (membership.user.role === "customer" && remaining === 0) {
    await prisma.user.update({
      where: { id: membership.userId },
      data: { isActive: false },
    });
    accountDeactivated = true;
  }

  return NextResponse.json({
    ok: true,
    accountDeactivated,
  });
}
