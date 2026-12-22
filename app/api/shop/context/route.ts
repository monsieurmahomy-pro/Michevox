import { NextResponse } from "next/server";
import { getCurrentUserFromCookie } from "@/lib/current-user";
import { getAccountOwnerId } from "@/lib/account";
import { loadDashboardShopData } from "@/lib/shop/dashboard-data";

export async function GET(request: Request) {
  const user = await getCurrentUserFromCookie();
  if (!user) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });

  const ownerId = await getAccountOwnerId(user.userId);
  const shopId = new URL(request.url).searchParams.get("shopId") || null;

  const data = await loadDashboardShopData(ownerId, shopId);
  return NextResponse.json(data);
}
