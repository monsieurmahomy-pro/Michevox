import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requirePlatformAdmin } from "@/lib/admin-auth";
import { notifyShopOwner } from "@/lib/notifications";
import { activateShopCertification, revokeShopCertification } from "@/lib/shop/certification";

const schema = z.object({
  action: z.enum(["suspend", "unsuspend", "publish", "unpublish", "certify", "revoke_certification"]),
  reason: z.string().optional(),
});

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } }
) {
  const { user, error } = await requirePlatformAdmin();
  if (!user) return NextResponse.json({ error }, { status: 403 });

  const parsed = schema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Action invalide" }, { status: 400 });
  }

  const shop = await prisma.shop.findUnique({ where: { id: params.id } });
  if (!shop) {
    return NextResponse.json({ error: "Boutique introuvable" }, { status: 404 });
  }

  const now = new Date();
  let data: Record<string, unknown> = {};

  switch (parsed.data.action) {
    case "suspend":
      data = {
        isSuspended: true,
        isPublished: false,
        suspendedAt: now,
        suspendedReason: parsed.data.reason?.trim() || "Non-respect des règles Michevox",
        suspendedByUserId: user.userId,
      };
      break;
    case "unsuspend":
      data = {
        isSuspended: false,
        suspendedAt: null,
        suspendedReason: null,
        suspendedByUserId: null,
      };
      break;
    case "publish":
      if (shop.isSuspended) {
        return NextResponse.json(
          { error: "Réactivez d'abord la boutique (levée de suspension)" },
          { status: 400 }
        );
      }
      data = { isPublished: true };
      break;
    case "unpublish":
      data = { isPublished: false };
      break;
    case "certify":
    case "revoke_certification": {
      if (parsed.data.action === "certify") {
        await activateShopCertification(shop.id);
        await notifyShopOwner(shop.id, {
          type: "shop",
          title: "Boutique certifiée",
          body: "Votre boutique est maintenant certifiée. Vos produits sont mis en avant sur le Marketplace.",
          href: "/dashboard/shop",
        });
      } else {
        await revokeShopCertification(shop.id);
      }
      const certifiedShop = await prisma.shop.findUnique({
        where: { id: params.id },
        include: { user: { select: { name: true, email: true } } },
      });
      return NextResponse.json({ shop: certifiedShop });
    }
  }

  const updated = await prisma.shop.update({
    where: { id: params.id },
    data,
    include: { user: { select: { name: true, email: true } } },
  });

  if (parsed.data.action === "suspend") {
    await notifyShopOwner(shop.id, {
      type: "shop",
      title: "Boutique suspendue",
      body: updated.suspendedReason ?? undefined,
      href: "/dashboard/shop",
    });
  } else if (parsed.data.action === "unsuspend") {
    await notifyShopOwner(shop.id, {
      type: "shop",
      title: "Suspension levée",
      body: "Votre boutique peut être republiée depuis le dashboard.",
      href: "/dashboard/shop",
    });
  }

  return NextResponse.json({ shop: updated });
}
