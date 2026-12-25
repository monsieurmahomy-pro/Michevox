import { NextResponse } from "next/server";
import { z } from "zod";
import { requirePlatformAdmin } from "@/lib/admin-auth";
import {
  approveWithdrawal,
  completeWithdrawal,
  rejectWithdrawal,
} from "@/lib/wallet/withdrawal-service";

const schema = z.object({
  action: z.enum(["approve", "reject", "complete"]),
  reason: z.string().optional(),
});

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } }
) {
  const { user, error } = await requirePlatformAdmin("withdrawals");
  if (!user) return NextResponse.json({ error: error ?? "Admin requis" }, { status: 403 });

  const parsed = schema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Action invalide" }, { status: 400 });
  }

  try {
    if (parsed.data.action === "approve") {
      const r = await approveWithdrawal(params.id, user.userId);
      return NextResponse.json(r);
    }
    if (parsed.data.action === "reject") {
      const r = await rejectWithdrawal(
        params.id,
        user.userId,
        parsed.data.reason ?? "Rejeté par l'administrateur"
      );
      return NextResponse.json(r);
    }
    const r = await completeWithdrawal(params.id);
    return NextResponse.json(r);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Erreur" },
      { status: 500 }
    );
  }
}
