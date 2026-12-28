import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUserFromCookie } from "@/lib/current-user";
import { isPermissionDenied, requirePermission } from "@/lib/account";
import { requireOwnedShop } from "@/lib/shop-access";
import { generateProductDraftFromImages } from "@/lib/ai-product-agent";

const schema = z.object({
  shopId: z.string().min(1),
  imageUrls: z.array(z.string().url()).min(1).max(8),
  hint: z.string().max(2000).optional(),
});

export async function POST(request: Request) {
  const user = await getCurrentUserFromCookie();
  if (!user) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });

  try {
    await requirePermission(user.userId, "shop");
  } catch (error) {
    if (isPermissionDenied(error)) {
      return NextResponse.json({ error: "Permission boutique requise" }, { status: 403 });
    }
    throw error;
  }

  const parsed = schema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Images du produit requises" },
      { status: 400 }
    );
  }

  try {
    await requireOwnedShop(user.userId, parsed.data.shopId);
  } catch {
    return NextResponse.json({ error: "Boutique introuvable" }, { status: 404 });
  }

  try {
    const draft = await generateProductDraftFromImages({
      shopId: parsed.data.shopId,
      imageUrls: parsed.data.imageUrls,
      hint: parsed.data.hint,
    });
    return NextResponse.json({ draft });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Génération impossible";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
