const FROM =
  process.env.EMAIL_FROM?.trim() || "Michevox <noreply@michevox.com>";

export function isEmailConfigured() {
  return Boolean(
    process.env.RESEND_API_KEY?.trim() ||
      (process.env.SMTP_HOST?.trim() && process.env.SMTP_USER?.trim() && process.env.SMTP_PASS?.trim())
  );
}

export type SendEmailInput = {
  to: string | string[];
  subject: string;
  html: string;
  text?: string;
};

export function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function emailLayout(title: string, bodyHtml: string) {
  return `<!DOCTYPE html>
<html lang="fr">
<body style="margin:0;padding:0;background:#f4f4f5;font-family:Arial,sans-serif;color:#18181b;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f4f4f5;padding:24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="560" cellspacing="0" cellpadding="0" style="max-width:560px;background:#ffffff;border-radius:16px;overflow:hidden;">
          <tr>
            <td style="background:#16a34a;color:#fff;padding:18px 24px;font-size:18px;font-weight:700;">Michevox</td>
          </tr>
          <tr>
            <td style="padding:28px 24px;">
              <h1 style="margin:0 0 16px;font-size:20px;">${escapeHtml(title)}</h1>
              ${bodyHtml}
            </td>
          </tr>
          <tr>
            <td style="padding:0 24px 24px;font-size:12px;color:#71717a;">
              Message envoyé automatiquement par Michevox. Ne répondez pas à cet email.
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

async function sendViaSmtp(input: SendEmailInput, recipients: string[]) {
  const host = process.env.SMTP_HOST?.trim();
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASS?.trim();
  if (!host || !user || !pass) return { ok: false as const };

  try {
    const nodemailer = await import("nodemailer");
    const createTransport =
      nodemailer.createTransport ??
      (nodemailer as { default?: { createTransport: typeof nodemailer.createTransport } }).default
        ?.createTransport;
    if (!createTransport) return { ok: false as const };
    const transporter = createTransport({
      host,
      port: Number(process.env.SMTP_PORT ?? 587),
      secure: process.env.SMTP_SECURE === "true",
      auth: { user, pass },
    });
    await transporter.sendMail({
      from: FROM,
      to: recipients.join(", "),
      subject: input.subject,
      html: input.html,
      text: input.text,
    });
    return { ok: true as const };
  } catch (error) {
    console.error("[email] SMTP", error);
    return { ok: false as const };
  }
}

export async function sendEmail(input: SendEmailInput): Promise<{ ok: boolean }> {
  const recipients = (Array.isArray(input.to) ? input.to : [input.to])
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);

  if (recipients.length === 0) return { ok: false };

  const smtp = await sendViaSmtp(input, recipients);
  if (smtp.ok) return { ok: true };

  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) {
    console.warn("[email] aucun transporteur configuré (SMTP gratuit ou Resend)");
    return { ok: false };
  }

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: FROM,
        to: recipients,
        subject: input.subject,
        html: input.html,
        text: input.text,
      }),
    });

    if (!res.ok) {
      const detail = await res.text().catch(() => "");
      console.error("[email] envoi refusé", res.status, detail.slice(0, 400));
      return { ok: false };
    }
    return { ok: true };
  } catch (error) {
    console.error("[email] erreur réseau", error);
    return { ok: false };
  }
}

export function resetPasswordEmailHtml(resetUrl: string) {
  return emailLayout(
    "Réinitialisation du mot de passe",
    `<p style="margin:0 0 16px;line-height:1.5;">Vous avez demandé à réinitialiser votre mot de passe Michevox.</p>
     <p style="margin:0 0 20px;"><a href="${escapeHtml(resetUrl)}" style="display:inline-block;background:#16a34a;color:#fff;text-decoration:none;padding:12px 18px;border-radius:10px;font-weight:600;">Choisir un nouveau mot de passe</a></p>
     <p style="margin:0;font-size:13px;color:#71717a;">Ce lien expire dans 1 heure. Si vous n'êtes pas à l'origine de cette demande, ignorez cet email.</p>`
  );
}

export function teamInviteEmailHtml(inviteUrl: string, inviterName?: string) {
  const who = inviterName ? escapeHtml(inviterName) : "Un commerçant Michevox";
  return emailLayout(
    "Invitation à rejoindre une équipe",
    `<p style="margin:0 0 16px;line-height:1.5;">${who} vous invite à rejoindre son espace Michevox.</p>
     <p style="margin:0 0 20px;"><a href="${escapeHtml(inviteUrl)}" style="display:inline-block;background:#16a34a;color:#fff;text-decoration:none;padding:12px 18px;border-radius:10px;font-weight:600;">Accepter l'invitation</a></p>`
  );
}

export function contactAckEmailHtml(name: string) {
  return emailLayout(
    "Nous avons bien reçu votre message",
    `<p style="margin:0 0 12px;">Bonjour ${escapeHtml(name)},</p>
     <p style="margin:0;line-height:1.5;">Merci de nous avoir contactés. Un membre de l'équipe Michevox vous répondra dès que possible.</p>`
  );
}

export function newOrderOwnerEmailHtml(params: {
  shopName: string;
  customerName: string;
  totalLabel: string;
  itemSummary: string;
  dashboardUrl: string;
}) {
  return emailLayout(
    `Nouvelle commande — ${params.shopName}`,
    `<p style="margin:0 0 12px;"><strong>${escapeHtml(params.customerName)}</strong> vient de commander pour <strong>${escapeHtml(params.totalLabel)}</strong>.</p>
     <p style="margin:0 0 16px;white-space:pre-wrap;">${escapeHtml(params.itemSummary)}</p>
     <p style="margin:0;"><a href="${escapeHtml(params.dashboardUrl)}" style="display:inline-block;background:#16a34a;color:#fff;text-decoration:none;padding:12px 18px;border-radius:10px;font-weight:600;">Voir la commande</a></p>`
  );
}

export function newOrderCustomerEmailHtml(params: {
  shopName: string;
  totalLabel: string;
  itemSummary: string;
  shopUrl: string;
}) {
  return emailLayout(
    `Commande confirmée — ${params.shopName}`,
    `<p style="margin:0 0 12px;">Merci pour votre commande chez <strong>${escapeHtml(params.shopName)}</strong>.</p>
     <p style="margin:0 0 8px;">Montant : <strong>${escapeHtml(params.totalLabel)}</strong></p>
     <p style="margin:0 0 16px;white-space:pre-wrap;">${escapeHtml(params.itemSummary)}</p>
     <p style="margin:0;"><a href="${escapeHtml(params.shopUrl)}" style="color:#16a34a;">Retourner à la boutique</a></p>`
  );
}
