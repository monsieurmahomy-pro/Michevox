import { getPlatformCommissionRate } from "@/lib/wallet/constants";

export function getPlatformCommissionPercent(): number {
  return Math.round(getPlatformCommissionRate() * 1000) / 10;
}

export const PLATFORM_ACCESS_MESSAGE =
  "Accès gratuit à toute la plateforme. Michevox prélève une commission uniquement sur vos ventes en ligne.";
