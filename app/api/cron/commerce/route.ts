import { NextResponse } from "next/server";
import { processAutoEscrowReleases } from "@/lib/wallet/escrow-service";
import { processAbandonedCartReminders } from "@/lib/commerce/abandoned-cart";

function isAuthorized(request: Request) {
  if (request.headers.get("x-vercel-cron") === "1") return true;
  const secret =
    process.env.SCHEDULE_CRON_SECRET?.trim() || process.env.CRON_SECRET?.trim();
  const auth = request.headers.get("authorization");
  const bearer = auth?.startsWith("Bearer ") ? auth.slice(7) : null;
  const headerSecret = request.headers.get("x-cron-secret");
  if (!secret) return false;
  return bearer === secret || headerSecret === secret;
}

async function runCron() {
  const [escrow, abandoned] = await Promise.all([
    processAutoEscrowReleases(),
    processAbandonedCartReminders(),
  ]);
  return { escrow, abandoned };
}

export async function GET(request: Request) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }
  const result = await runCron();
  return NextResponse.json({ ok: true, ...result });
}

export async function POST(request: Request) {
  return GET(request);
}
