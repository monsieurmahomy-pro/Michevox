/**

 * LengoPay Payment Integration (API v1 — aligné SDK officiel lengopay_flutter)

 *

 * POST {base}/payments

 * Authorization: Basic <licenseKey>  (clé brute, sans re-encoder)

 *

 * Body JSON :

 *   { websiteid, amount, currency, return_url?, callback_url? }

 *

 * Variables d'environnement :

 *   LENGOPAY_LICENSE_KEY ou LENGOPAY_API_KEY — clé de licence (portail marchand)

 *   LENGOPAY_MERCHANT_ID ou LENGOPAY_WEBSITE_ID — websiteid

 *   LENGOPAY_API_BASE_URL — ex. https://portal.lengopay.com/api/v1

 *   LENGOPAY_USE_SANDBOX=true — force https://sandbox.lengopay.com/api/v1

 *   LENGOPAY_AUTH_MODE=raw|base64|pair — défaut raw (SDK)

 */



const SANDBOX_BASE = "https://sandbox.lengopay.com/api/v1";

const PRODUCTION_BASE = "https://portal.lengopay.com/api/v1";



type LengoPayCheckoutInput = {

  orderId: string;

  amount: number;

  currency: string;

  country?: string;

  merchantId?: string;

  returnUrl?: string;

  failureUrl?: string;

  callbackUrl?: string;

};



function resolveLengoPayBaseUrl(): string {

  const explicit = process.env.LENGOPAY_API_BASE_URL?.trim();

  if (explicit) {

    return explicit.replace(/\/payments\/?$/i, "").replace(/\/$/, "");

  }

  if (process.env.LENGOPAY_USE_SANDBOX === "true") {

    return SANDBOX_BASE;

  }

  return PRODUCTION_BASE;

}

/** URL publique pour return_url / callback_url (doit être accessible par LengoPay). */
export function resolvePublicAppBaseUrl(): string {
  const raw =
    process.env.LENGOPAY_PUBLIC_BASE_URL?.trim() ||
    process.env.APP_BASE_URL?.trim() ||
    "http://localhost:3000";
  return raw.replace(/\/$/, "");
}

function assertLengoPayPublicUrls(appBase: string, apiBase: string) {
  if (process.env.LENGOPAY_ALLOW_LOCAL_URLS === "true") return;

  const isHttps = appBase.startsWith("https://");
  const isLocal = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?/i.test(appBase);

  if (isLocal) {
    throw new Error(
      "LengoPay ne peut pas charger la page de paiement avec APP_BASE_URL en localhost. " +
        "Utilisez une URL HTTPS publique (ex. ngrok) : LENGOPAY_PUBLIC_BASE_URL=https://votre-tunnel.ngrok-free.app"
    );
  }

  if (apiBase.includes("portal.lengopay.com") && !isHttps) {
    throw new Error(
      "En production LengoPay, return_url et callback_url doivent être en HTTPS."
    );
  }
}

function normalizeLicenseKey(raw: string): string {

  let key = raw.trim();

  if (/^basic\s+/i.test(key)) {

    key = key.replace(/^basic\s+/i, "").trim();

  }

  return key;

}



function getLicenseKey(): string {

  const raw =

    process.env.LENGOPAY_LICENSE_KEY?.trim() ||

    process.env.LENGOPAY_API_KEY?.trim() ||

    "";

  const key = normalizeLicenseKey(raw);

  if (!key) {

    throw new Error(

      "Configuration LengoPay manquante : définissez LENGOPAY_LICENSE_KEY (ou LENGOPAY_API_KEY) avec la clé de licence du portail marchand."

    );

  }

  return key;

}



function buildAuthorizationHeader(): string {

  const licenseKey = getLicenseKey();

  const mode = (process.env.LENGOPAY_AUTH_MODE ?? "raw").toLowerCase();

  const secret = process.env.LENGOPAY_SECRET?.trim();



  if (mode === "pair" && secret) {

    return `Basic ${Buffer.from(`${licenseKey}:${secret}`, "utf8").toString("base64")}`;

  }

  if (mode === "base64") {

    return `Basic ${Buffer.from(licenseKey, "utf8").toString("base64")}`;

  }

  return `Basic ${licenseKey}`;

}



function getLengoPayConfig(merchantIdOverride?: string) {

  const websiteId =

    merchantIdOverride?.trim() ||

    process.env.LENGOPAY_WEBSITE_ID?.trim() ||

    process.env.LENGOPAY_MERCHANT_ID?.trim() ||

    "";

  if (!websiteId) {

    throw new Error(

      "Configuration LengoPay manquante : LENGOPAY_MERCHANT_ID ou LENGOPAY_WEBSITE_ID (websiteid) est requis."

    );

  }

  return { websiteId };

}



export function isLengoPayEnabled() {

  return Boolean(

    process.env.LENGOPAY_LICENSE_KEY?.trim() || process.env.LENGOPAY_API_KEY?.trim()

  );

}



/** Devises supportées : GNF, XOF, USD */

function normalizeLengoPayCurrency(currency: string, country?: string): string {

  const c = (currency ?? "").toUpperCase().trim();

  if (c === "GNF" || c === "XOF" || c === "USD") return c;

  const countryCode = (country ?? "").toUpperCase();

  if (countryCode === "GN") return "GNF";

  return "GNF";

}



function buildPaymentBody(input: LengoPayCheckoutInput, websiteId: string) {

  const appBase = resolvePublicAppBaseUrl();

  const amount = Math.round(Number(input.amount));

  if (!Number.isFinite(amount) || amount <= 0) {

    throw new Error("Montant invalide pour le paiement LengoPay");

  }



  const callbackUrl =

    input.callbackUrl?.trim() ||

    process.env.LENGOPAY_WEBHOOK_URL?.trim() ||

    `${appBase}/api/payments/lengopay/webhook`;



  const returnUrl =

    input.returnUrl?.trim() ||

    input.failureUrl?.trim() ||

    `${appBase}/`;



  const body: Record<string, string | number> = {

    websiteid: websiteId,

    amount,

    currency: normalizeLengoPayCurrency(input.currency, input.country),

    return_url: returnUrl,

    callback_url: callbackUrl,

  };



  return body;

}



function extractLengoPayError(payload: Record<string, unknown>, status: number): string {

  const msg =

    (typeof payload?.message === "string" && payload.message) ||

    (typeof payload?.error === "string" && payload.error) ||

    (typeof payload?.error === "object" &&

      payload.error !== null &&

      typeof (payload.error as { message?: string }).message === "string" &&

      (payload.error as { message: string }).message) ||

    `Erreur LengoPay (${status})`;

  return msg;

}



function enrichAuthError(message: string, status: number, baseUrl: string): string {

  if (status !== 401) return message;

  const envLabel = baseUrl.includes("sandbox") ? "sandbox" : "production (portal)";

  const trimmed = message.replace(/!+$/, "").trim();

  return (

    `${trimmed} — Authentification LengoPay refusée (${envLabel}). ` +

    "Vérifiez que LENGOPAY_LICENSE_KEY contient bien la « clé de licence » du portail LengoPay " +

    "(pas LENGOPAY_WEBHOOK_SECRET), sans le préfixe « Basic ». " +

    "Pour les tests locaux, utilisez une clé sandbox avec LENGOPAY_USE_SANDBOX=true " +

    "et LENGOPAY_API_BASE_URL=https://sandbox.lengopay.com/api/v1."

  );

}



export async function createLengoPayCheckout(input: LengoPayCheckoutInput) {

  const baseUrl = resolveLengoPayBaseUrl();

  const appBase = resolvePublicAppBaseUrl();

  assertLengoPayPublicUrls(appBase, baseUrl);

  const { websiteId } = getLengoPayConfig(input.merchantId);

  const body = buildPaymentBody(input, websiteId);



  const response = await fetch(`${baseUrl}/payments`, {

    method: "POST",

    headers: {

      "Content-Type": "application/json",

      Accept: "application/json",

      Authorization: buildAuthorizationHeader(),

    },

    body: JSON.stringify(body),

  });



  let payload: Record<string, unknown> = {};

  try {

    payload = (await response.json()) as Record<string, unknown>;

  } catch {

    payload = {};

  }



  if (!response.ok) {

    const msg = extractLengoPayError(payload, response.status);

    throw new Error(enrichAuthError(msg, response.status, baseUrl));

  }



  const rawPaymentUrl = payload?.payment_url ?? null;

  const payId = payload?.pay_id ?? null;

  const status = String(payload?.status ?? "");



  if (!rawPaymentUrl) {

    throw new Error("LengoPay n'a pas retourné d'URL de paiement");

  }

  if (status && status.toLowerCase() !== "success") {

    throw new Error(`LengoPay : initialisation refusée (statut ${status})`);

  }

  return {

    checkoutUrl: String(rawPaymentUrl),

    paymentReference: String(payId ?? input.orderId),

    payId: payId ? String(payId) : null,

    raw: payload,

  };

}



/** Vérifie le statut d'une transaction (API transaction/status). */
export async function fetchLengoPayTransactionStatus(payId: string, merchantId?: string) {
  const baseUrl = resolveLengoPayBaseUrl();
  const { websiteId } = getLengoPayConfig(merchantId);
  const response = await fetch(`${baseUrl}/transaction/status`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      Authorization: buildAuthorizationHeader(),
    },
    body: JSON.stringify({ pay_id: payId, websiteid: websiteId }),
  });
  try {
    return (await response.json()) as Record<string, unknown>;
  } catch {
    return { error: `HTTP ${response.status}` };
  }
}

export function normalizeLengoPayStatus(status: string | undefined) {

  const s = (status ?? "").toUpperCase();

  if (s === "SUCCESS" || s === "SUCCESSFUL" || s === "PAID" || s === "COMPLETED") {

    return "paid";

  }

  if (s === "FAILED" || s === "ERROR" || s === "CANCELLED" || s === "CANCELED") {

    return "failed";

  }

  return "pending";

}

/** Extrait pay_id depuis webhook ou réponse API status. */
export function extractLengoPayPayId(
  payload: Record<string, unknown>
): string | null {
  const direct = [
    payload.pay_id,
    payload.payId,
    payload.payment_id,
    payload.paymentId,
    payload.reference,
  ];
  for (const v of direct) {
    if (v != null && String(v).trim()) return String(v).trim();
  }
  const data = payload.data;
  if (data && typeof data === "object" && !Array.isArray(data)) {
    return extractLengoPayPayId(data as Record<string, unknown>);
  }
  return null;
}

function readStatusField(payload: Record<string, unknown>): string {
  const fields = [
    payload.status,
    payload.payment_status,
    payload.transaction_status,
    payload.state,
  ];
  for (const v of fields) {
    if (v != null && String(v).trim()) return String(v);
  }
  const data = payload.data;
  if (data && typeof data === "object" && !Array.isArray(data)) {
    const nested = readStatusField(data as Record<string, unknown>);
    if (nested) return nested;
  }
  return "";
}

/** Statut normalisé depuis un callback ou une réponse API LengoPay. */
export function resolvePaymentStatusFromLengoPayPayload(
  payload: Record<string, unknown>
): "paid" | "failed" | "pending" {
  const fromField = normalizeLengoPayStatus(readStatusField(payload));
  if (fromField !== "pending") return fromField;

  const msg = String(payload.message ?? payload.msg ?? "").toUpperCase();
  if (msg.includes("SUCCESS") || msg.includes("RÉUSSI") || msg.includes("REUSSI")) {
    return "paid";
  }
  if (msg.includes("FAIL") || msg.includes("ÉCHOU") || msg.includes("ECHOOU")) {
    return "failed";
  }

  const successFlag = payload.success ?? payload.is_paid ?? payload.paid;
  if (successFlag === true || successFlag === "true" || successFlag === 1) {
    return "paid";
  }

  return "pending";
}

export function resolvePaymentStatusFromLengoPayApi(
  payload: Record<string, unknown>
): "paid" | "failed" | "pending" {
  return resolvePaymentStatusFromLengoPayPayload(payload);
}


