/** Chiffres uniquement, pour comparaison WhatsApp / wa.me / tel */
export function normalizePhoneDigits(phone: string) {
  return phone.replace(/[^\d]/g, "");
}

const PLACEHOLDER_PATTERN =
  /^(your-|change-me|example|xxx|test-token|placeholder)/i;

export function isPlaceholderCredential(value: string | null | undefined) {
  if (!value?.trim()) return true;
  return PLACEHOLDER_PATTERN.test(value.trim());
}

/**
 * Format E.164 sans le + pour l'API WhatsApp Cloud.
 * Les numéros locaux (0…) reçoivent l'indicatif par défaut (WHATSAPP_DEFAULT_COUNTRY_CODE, ex. 242).
 */
export function formatPhoneForWhatsApp(
  phone: string,
  defaultCountryCode?: string
) {
  const country =
    defaultCountryCode?.replace(/\D/g, "") ||
    process.env.WHATSAPP_DEFAULT_COUNTRY_CODE?.replace(/\D/g, "") ||
    "242";

  let digits = normalizePhoneDigits(phone);

  if (!digits) {
    throw new Error(
      "Numéro de téléphone invalide. Utilisez le format international (ex. 242061234567)."
    );
  }

  if (digits.startsWith("0")) {
    digits = country + digits.slice(1);
  }

  if (digits.length < 10 || digits.length > 15) {
    throw new Error(
      `Numéro invalide (${digits.length} chiffres). Vérifiez l'indicatif pays sur le contact.`
    );
  }

  return digits;
}
