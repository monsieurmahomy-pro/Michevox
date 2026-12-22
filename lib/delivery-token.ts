import { randomBytes } from "crypto";

/** Token unique pour lien public de confirmation livraison (client). */
export function generateDeliveryConfirmToken(): string {
  return randomBytes(32).toString("hex");
}
