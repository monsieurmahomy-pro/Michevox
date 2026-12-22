import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUserFromCookie } from "@/lib/current-user";
import { buildCampaignRecipients } from "@/lib/campaign-executor";
import { getAccountOwnerId, isPermissionDenied, requirePermission } from "@/lib/account";

const schema = z.object({
  name: z.string().min(1),
  channel: z.enum(["facebook", "tiktok"]).default("facebook"),
  message: z.string().min(1),
  shopId: z.string().optional().nullable(),
  segmentTags: z.string().optional(),
  segmentStage: z.string().optional(),
  scheduledAt: z.string().optional(),
  landingUrl: z.string().url().optional().or(z.literal("")),
  budgetGnf: z.number().positive().optional().nullable(),
  antiBanEnabled: z.boolean().optional(),
  minDelaySec: z.number().optional(),
  maxDelaySec: z.number().optional(),
});

export async function GET() {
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
  const campaigns = await prisma.campaign.findMany({
    where: { userId: ownerId },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({ campaigns });
}

export async function POST(request: Request) {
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

  const parsed = schema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Données invalides" }, { status: 400 });
  }

  const { scheduledAt, landingUrl, ...rest } = parsed.data;
  const ownerId = await getAccountOwnerId(user.userId);
  const campaign = await prisma.campaign.create({
    data: {
      ...rest,
      userId: ownerId,
      shopId: rest.shopId ?? null,
      landingUrl: landingUrl?.trim() || null,
      antiBanEnabled: false,
      status: scheduledAt ? "scheduled" : "draft",
      scheduledAt: scheduledAt ? new Date(scheduledAt) : null,
    },
  });

  const count = await buildCampaignRecipients(campaign.id);
  return NextResponse.json({ campaign: { ...campaign, totalRecipients: count } }, { status: 201 });
}
