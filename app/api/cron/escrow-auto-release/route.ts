import { NextResponse } from "next/server";
import { processAutoEscrowReleases } from "@/lib/wallet/escrow-service";

/** Libère les ventes dont le client n'a pas confirmé dans le délai (3j Conakry / 7j intérieur). */
export async function POST(request: Request) {
  const secret = process.env.SCHEDULE_CRON_SECRET?.trim();
  const auth = request.headers.get("authorization");
  const bearer = auth?.startsWith("Bearer ") ? auth.slice(7) : null;
  const headerSecret = request.headers.get("x-cron-secret");

  if (!secret || (bearer !== secret && headerSecret !== secret)) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  const result = await processAutoEscrowReleases();
  return NextResponse.json({ ok: true, ...result });
}
