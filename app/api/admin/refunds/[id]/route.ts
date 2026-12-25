import { NextResponse } from "next/server";
import { requirePlatformAdmin } from "@/lib/admin-auth";
import { listRefundRequests, processRefundRequest } from "@/lib/wallet/refund-service";
import { z } from "zod";

export async function GET(request: Request) {
  const { user, error } = await requirePlatformAdmin("refunds");
  if (!user) return NextResponse.json({ error }, { status: 403 });

  const shopId = new URL(request.url).searchParams.get("shopId") ?? undefined;
  const status = new URL(request.url).searchParams.get("status") ?? undefined;

  const refunds = await listRefundRequests({ shopId, status });
  return NextResponse.json({
    refunds: refunds.map((r) => ({
      ...r,
      createdAt: r.createdAt.toISOString(),
      updatedAt: r.updatedAt.toISOString(),
      processedAt: r.processedAt?.toISOString() ?? null,
    })),
  });
}

const patchSchema = z.object({
  action: z.enum(["approve", "reject", "complete"]),
  adminNotes: z.string().optional(),
});

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } }
) {
  const { user, error } = await requirePlatformAdmin("refunds");
  if (!user) return NextResponse.json({ error }, { status: 403 });

  try {
    const body = await request.json();
    const parsed = patchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Action invalide" }, { status: 400 });
    }

    const refund = await processRefundRequest({
      refundId: params.id,
      action: parsed.data.action,
      adminUserId: user.userId,
      adminNotes: parsed.data.adminNotes,
    });
    return NextResponse.json({ refund });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Erreur";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
