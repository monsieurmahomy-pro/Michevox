import { formatPhoneForWhatsApp } from "@/lib/phone";

type SendSmsInput = {
  to: string;
  body: string;
};

function getTwilioConfig() {
  const accountSid = process.env.TWILIO_ACCOUNT_SID?.trim();
  const authToken = process.env.TWILIO_AUTH_TOKEN?.trim();
  const from = process.env.TWILIO_PHONE_NUMBER?.trim();

  if (
    !accountSid ||
    !authToken ||
    !from ||
    accountSid.includes("your-") ||
    authToken.includes("your-")
  ) {
    throw new Error(
      "SMS non configuré : définissez TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN et TWILIO_PHONE_NUMBER dans .env"
    );
  }

  return { accountSid, authToken, from };
}

export async function sendSmsMessage(input: SendSmsInput) {
  const { accountSid, authToken, from } = getTwilioConfig();
  const to = `+${formatPhoneForWhatsApp(input.to)}`;

  const url = `https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`;
  const body = new URLSearchParams({
    To: to,
    From: from,
    Body: input.body,
  });

  const auth = Buffer.from(`${accountSid}:${authToken}`).toString("base64");
  const response = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Basic ${auth}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: body.toString(),
  });

  const data = (await response.json()) as { message?: string; sid?: string };
  if (!response.ok) {
    throw new Error(data.message ?? `Erreur Twilio (${response.status})`);
  }

  return { sid: data.sid };
}

export function isSmsConfigured() {
  try {
    getTwilioConfig();
    return true;
  } catch {
    return false;
  }
}
