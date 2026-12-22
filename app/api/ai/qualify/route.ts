import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUserFromCookie } from "@/lib/current-user";
import { qualifyContactWithAi } from "@/lib/ai-assistant";

const schema = z.object({ contactId: z.string().min(1) });

export async function POST(request: Request) {
  const user = await getCurrentUserFromCookie();
  if (!user) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });

  const parsed = schema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "contactId requis" }, { status: 400 });
  }

  const result = await qualifyContactWithAi(user.userId, parsed.data.contactId);
  if (!result) {
    return NextResponse.json({ error: "Contact introuvable" }, { status: 404 });
  }
  return NextResponse.json({ qualification: result });
}
