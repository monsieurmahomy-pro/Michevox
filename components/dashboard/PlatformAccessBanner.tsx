"use client";

import { Sparkles } from "lucide-react";
import { PLATFORM_ACCESS_MESSAGE } from "@/lib/platform";

function commissionPercentLabel(): number {
  const raw = process.env.NEXT_PUBLIC_PLATFORM_COMMISSION_RATE?.trim();
  const n = raw ? parseFloat(raw) : 0.05;
  if (Number.isNaN(n) || n < 0 || n >= 1) return 5;
  return Math.round(n * 1000) / 10;
}

export default function PlatformAccessBanner() {
  const pct = commissionPercentLabel();

  return (
    <div className="mb-4 flex items-start gap-3 rounded-xl border border-primary/20 bg-primary/5 px-4 py-3 text-sm">
      <Sparkles className="h-5 w-5 text-primary shrink-0 mt-0.5" />
      <div>
        <p className="font-medium text-foreground">Accès plateforme 100 % gratuit</p>
        <p className="text-muted-foreground mt-0.5">
          {PLATFORM_ACCESS_MESSAGE} Commission actuelle :{" "}
          <span className="font-semibold text-foreground">{pct}%</span> par vente (escrow
          jusqu&apos;à livraison confirmée).
        </p>
      </div>
    </div>
  );
}
