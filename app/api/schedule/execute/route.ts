import { NextResponse } from "next/server";
import { executeDueScheduledMessages } from "@/lib/schedule-executor";

function isAuthorized(request: Request) {
  const secret = process.env.SCHEDULE_CRON_SECRET;
  if (!secret) {
    return false;
  }

  const authHeader = request.headers.get("authorization");
  const token = authHeader?.replace("Bearer ", "");
  return token === secret;
}

export async function POST(request: Request) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  const result = await executeDueScheduledMessages();
  return NextResponse.json({
    message: "Execution terminee",
    ...result,
  });
}
