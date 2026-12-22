import { normalizePhoneDigits } from "@/lib/phone";

export type ParsedInboundMessage = {
  fromDigits: string;
  waMessageId: string | null;
  messageType: string;
  body: string;
  mediaId: string | null;
  mediaMimeType: string | null;
  mediaCaption: string | null;
  filename: string | null;
};

export type ParsedStatus = {
  waMessageId: string;
  status: string;
};

export type ParsedWebhookPayload = {
  phoneNumberId: string | null;
  messages: ParsedInboundMessage[];
  statuses: ParsedStatus[];
  profileNameByFrom: Record<string, string | undefined>;
};

type WaMessage = {
  from?: string;
  id?: string;
  type?: string;
  text?: { body?: string };
  image?: { id?: string; mime_type?: string; caption?: string };
  document?: {
    id?: string;
    mime_type?: string;
    caption?: string;
    filename?: string;
  };
  audio?: { id?: string; mime_type?: string };
  video?: { id?: string; mime_type?: string; caption?: string };
};

export function parseWhatsAppWebhookPayload(payload: unknown): ParsedWebhookPayload {
  const profileNameByFrom: Record<string, string | undefined> = {};
  const messages: ParsedInboundMessage[] = [];
  const statuses: ParsedStatus[] = [];
  let phoneNumberId: string | null = null;

  const root = payload as {
    entry?: Array<{
      changes?: Array<{
        value?: {
          metadata?: { phone_number_id?: string };
          contacts?: Array<{ wa_id?: string; profile?: { name?: string } }>;
          messages?: WaMessage[];
          statuses?: Array<{ id?: string; status?: string }>;
        };
      }>;
    }>;
  };

  for (const entry of root.entry ?? []) {
    for (const change of entry.changes ?? []) {
      const value = change.value;
      if (!value) continue;
      phoneNumberId = value.metadata?.phone_number_id ?? phoneNumberId;

      for (const c of value.contacts ?? []) {
        const wa = c.wa_id ? normalizePhoneDigits(c.wa_id) : "";
        if (wa) profileNameByFrom[wa] = c.profile?.name;
      }

      for (const s of value.statuses ?? []) {
        if (s.id && s.status) {
          statuses.push({ waMessageId: String(s.id), status: String(s.status) });
        }
      }

      for (const m of value.messages ?? []) {
        const parsed = parseSingleInboundMessage(m);
        if (parsed) messages.push(parsed);
      }
    }
  }

  return { phoneNumberId, messages, statuses, profileNameByFrom };
}

function parseSingleInboundMessage(m: WaMessage): ParsedInboundMessage | null {
  const fromDigits = m.from ? normalizePhoneDigits(m.from) : "";
  if (!fromDigits) return null;

  const waMessageId = m.id ? String(m.id) : null;
  const type = m.type ?? "text";

  if (type === "text" && m.text?.body) {
    return {
      fromDigits,
      waMessageId,
      messageType: "text",
      body: m.text.body.trim(),
      mediaId: null,
      mediaMimeType: null,
      mediaCaption: null,
      filename: null,
    };
  }

  if (type === "image" && m.image?.id) {
    return {
      fromDigits,
      waMessageId,
      messageType: "image",
      body: m.image.caption?.trim() || "[Image]",
      mediaId: m.image.id,
      mediaMimeType: m.image.mime_type ?? "image/jpeg",
      mediaCaption: m.image.caption ?? null,
      filename: null,
    };
  }

  if (type === "document" && m.document?.id) {
    return {
      fromDigits,
      waMessageId,
      messageType: "document",
      body: m.document.caption?.trim() || m.document.filename || "[Document]",
      mediaId: m.document.id,
      mediaMimeType: m.document.mime_type ?? "application/octet-stream",
      mediaCaption: m.document.caption ?? null,
      filename: m.document.filename ?? null,
    };
  }

  if (type === "audio" && m.audio?.id) {
    return {
      fromDigits,
      waMessageId,
      messageType: "audio",
      body: "[Message vocal]",
      mediaId: m.audio.id,
      mediaMimeType: m.audio.mime_type ?? "audio/ogg",
      mediaCaption: null,
      filename: null,
    };
  }

  if (type === "video" && m.video?.id) {
    return {
      fromDigits,
      waMessageId,
      messageType: "video",
      body: m.video.caption?.trim() || "[Vidéo]",
      mediaId: m.video.id,
      mediaMimeType: m.video.mime_type ?? "video/mp4",
      mediaCaption: m.video.caption ?? null,
      filename: null,
    };
  }

  return null;
}

export function mapWaStatusToMessageStatus(waStatus: string): string | null {
  switch (waStatus) {
    case "sent":
      return "sent";
    case "delivered":
      return "delivered";
    case "read":
      return "read";
    case "failed":
      return "failed";
    default:
      return null;
  }
}
