const HINTS: Record<number, string> = {
  190: [
    "Le token WhatsApp (WHATSAPP_ACCESS_TOKEN) est invalide, expiré ou ne correspond pas à l’application Meta.",
    "Dans Meta for Developers → votre app → WhatsApp → API Setup : générez un token permanent (utilisateur système avec droit whatsapp_business_messaging).",
    "Copiez ce token dans .env (sans guillemets en trop ni espaces). Ne réutilisez pas un ancien token utilisateur de 1 h.",
    "Si une boutique a son propre token dans les paramètres boutique, vérifiez qu’il est correct ou videz-le pour utiliser le .env global.",
  ].join(" "),
  100: "Paramètre invalide (souvent le numéro du destinataire). Utilisez le format international : 242061234567.",
  131030:
    "Numéro non autorisé en mode test : ajoutez-le dans Meta → WhatsApp → API Setup → « To » (numéros de test).",
  131047:
    "Fenêtre de 24 h dépassée : le contact doit vous avoir écrit récemment, ou envoyez un modèle de message approuvé.",
  131026:
    "Le destinataire n’a pas WhatsApp ou le numéro est incorrect.",
};

export function enrichWhatsAppError(message: string, code?: number): string {
  if (code && HINTS[code]) {
    return `${message} — ${HINTS[code]}`;
  }
  if (message.toLowerCase().includes("authentication") || message.includes("190")) {
    return `${message} — ${HINTS[190]}`;
  }
  return message;
}
