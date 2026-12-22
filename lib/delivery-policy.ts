/**
 * Politique de livraison Michevox — Guinée
 * Conakry : 3 jours pour confirmer la réception
 * Intérieur : 7 jours
 */

export type DeliveryZone = "conakry" | "interior";

export const DELIVERY_CONFIRM_DAYS: Record<DeliveryZone, number> = {
  conakry: 3,
  interior: 7,
};

const CONAKRY_KEYWORDS = [
  "conakry",
  "kaloum",
  "dixinn",
  "ratoma",
  "matam",
  "matoto",
  "kagbelen",
  "sonfonia",
];

/** Déduit la zone à partir de la ville / instructions saisies par le client. */
export function resolveDeliveryZone(
  deliveryCity?: string | null,
  notes?: string | null
): DeliveryZone {
  const text = `${deliveryCity ?? ""} ${notes ?? ""}`.toLowerCase().trim();
  if (!text) return "interior";
  if (CONAKRY_KEYWORDS.some((k) => text.includes(k))) return "conakry";
  return "interior";
}

export function getDeliveryConfirmDays(zone: DeliveryZone): number {
  return DELIVERY_CONFIRM_DAYS[zone];
}

/** Date limite pour que le client confirme la réception (à partir du paiement). */
export function computeEscrowAutoReleaseAt(
  paidAt: Date,
  zone: DeliveryZone
): Date {
  const days = getDeliveryConfirmDays(zone);
  const d = new Date(paidAt);
  d.setDate(d.getDate() + days);
  return d;
}

export function formatDeliveryZoneLabel(zone: DeliveryZone): string {
  return zone === "conakry" ? "Conakry" : "Intérieur du pays";
}

export function formatConfirmWindow(zone: DeliveryZone): string {
  const days = getDeliveryConfirmDays(zone);
  return `${days} jour${days > 1 ? "s" : ""}`;
}
