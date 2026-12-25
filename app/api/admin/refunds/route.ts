import { NextResponse } from "next/server";
import { requirePlatformAdmin } from "@/lib/admin-auth";
import { listRefundRequests } from "@/lib/wallet/refund-service";

export async function GET(request: Request) {
  const { user, error } = await requirePlatformAdmin("refunds");
  if (!user) return NextResponse.json({ error }, { status: 403 });

  const shopId = new URL(request.url).searchParams.get("shopId") ?? undefined;
  const status = new URL(request.url).searchParams.get("status") ?? undefined;
  const refunds = await listRefundRequests({ shopId, status });
  return NextResponse.json({ refunds });
}
