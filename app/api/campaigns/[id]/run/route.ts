import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUserFromCookie } from "@/lib/current-user";
import { executeCampaignBatch } from "@/lib/campaign-executor";
import { getAccountOwnerId, isPermissionDenied, requirePermission } from "@/lib/account";

export async function POST(
  _request: Request,
  { params }: { params: { id: string } }
) {
  const user = await getCurrentUserFromCookie();
  if (!user) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });

  try {
    await requirePermission(user.userId, "campaigns");
  } catch (error) {
    if (isPermissionDenied(error)) {
      return NextResponse.json({ error: "Permission campagnes requise" }, { status: 403 });
    }
    throw error;
  }

  const ownerId = await getAccountOwnerId(user.userId);
  const campaign = await prisma.campaign.findFirst({
    where: { id: params.id, userId: ownerId },
  });
  if (!campaign) {
    return NextResponse.json({ error: "Campagne introuvable" }, { status: 404 });
  }

  if (campaign.status === "draft" || campaign.status === "scheduled") {
    await prisma.campaign.update({
      where: { id: campaign.id },
      data: { status: "running", startedAt: new Date() },
    });
  }

  const result = await executeCampaignBatch(campaign.id);
  return NextResponse.json({ ok: true, ...result });
}
