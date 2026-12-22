import { NextResponse } from "next/server";
import { getCurrentUserFromCookie } from "@/lib/current-user";
import { requireShopCustomer } from "@/lib/shop-customer-service";

export async function GET(
  _request: Request,
  { params }: { params: { slug: string } }
) {
  const session = await getCurrentUserFromCookie();
  if (!session) {
    return NextResponse.json({ customer: null }, { status: 401 });
  }

  try {
    const { shop, membership } = await requireShopCustomer(session.userId, params.slug);
    return NextResponse.json({
      customer: {
        id: membership.user.id,
        name: membership.user.name,
        email: membership.user.email,
        phone: membership.user.phone,
        contactId: membership.contactId,
        shopSlug: shop.slug,
        shopName: shop.name,
      },
    });
  } catch {
    return NextResponse.json({ customer: null }, { status: 403 });
  }
}
