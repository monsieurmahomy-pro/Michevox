export type OpenAiContentPart =
  | { type: "text"; text: string }
  | { type: "image_url"; image_url: { url: string } };

type OpenAiMessage = {
  role: "system" | "user" | "assistant";
  content: string | OpenAiContentPart[];
};

export type OpenAiChatResult =
  | { ok: true; text: string }
  | { ok: false; error: string; networkError?: boolean };

function openAiBaseUrl() {
  const base = process.env.OPENAI_BASE_URL?.trim() || "https://api.openai.com/v1";
  return base.replace(/\/$/, "");
}

export function isOpenAiConfigured() {
  const apiKey = process.env.OPENAI_API_KEY?.trim();
  return Boolean(apiKey && !apiKey.includes("your-"));
}

export async function callOpenAiChat(input: {
  model: string;
  messages: OpenAiMessage[];
  maxTokens?: number;
  temperature?: number;
  timeoutMs?: number;
  json?: boolean;
}): Promise<OpenAiChatResult> {
  const apiKey = process.env.OPENAI_API_KEY?.trim();
  if (!apiKey || apiKey.includes("your-")) {
    return { ok: false, error: "OPENAI_API_KEY non configuré" };
  }

  const timeoutMs = input.timeoutMs ?? 45_000;

  try {
    const res = await fetch(`${openAiBaseUrl()}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: input.model,
        messages: input.messages,
        max_tokens: input.maxTokens ?? 700,
        temperature: input.temperature ?? 0.6,
        ...(input.json ? { response_format: { type: "json_object" } } : {}),
      }),
      signal: AbortSignal.timeout(timeoutMs),
    });

    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
      error?: { message?: string };
    };

    if (!res.ok) {
      return {
        ok: false,
        error: data.error?.message ?? `Erreur OpenAI (${res.status})`,
      };
    }

    const text = data.choices?.[0]?.message?.content?.trim();
    if (!text) {
      return { ok: false, error: "Réponse OpenAI vide" };
    }

    return { ok: true, text };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Erreur réseau OpenAI";
    const networkError =
      message.includes("fetch failed") ||
      message.includes("Timeout") ||
      message.includes("timeout") ||
      message.includes("ECONNREFUSED") ||
      message.includes("ENOTFOUND");

    console.error("[OpenAI] chat/completions failed:", message, error);

    return {
      ok: false,
      error: networkError
        ? "Impossible de joindre l'API OpenAI (timeout ou réseau). Vérifiez votre connexion, un VPN ou un proxy."
        : message,
      networkError,
    };
  }
}

export type OpenAiImageResult =
  | { ok: true; buffer: Buffer; mimeType: string }
  | { ok: false; error: string };

export async function generateOpenAiImage(input: {
  prompt: string;
  size?: "1024x1024" | "1024x1792" | "1792x1024";
  timeoutMs?: number;
}): Promise<OpenAiImageResult> {
  const apiKey = process.env.OPENAI_API_KEY?.trim();
  if (!apiKey || apiKey.includes("your-")) {
    return { ok: false, error: "OPENAI_API_KEY non configuré" };
  }

  try {
    const res = await fetch(`${openAiBaseUrl()}/images/generations`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "dall-e-3",
        prompt: input.prompt,
        n: 1,
        size: input.size ?? "1024x1024",
        response_format: "b64_json",
        quality: "standard",
      }),
      signal: AbortSignal.timeout(input.timeoutMs ?? 90_000),
    });

    const data = (await res.json()) as {
      data?: Array<{ b64_json?: string; url?: string }>;
      error?: { message?: string };
    };

    if (!res.ok) {
      return { ok: false, error: data.error?.message ?? `Erreur OpenAI Images (${res.status})` };
    }

    const b64 = data.data?.[0]?.b64_json;
    if (b64) {
      return { ok: true, buffer: Buffer.from(b64, "base64"), mimeType: "image/png" };
    }

    const url = data.data?.[0]?.url;
    if (url) {
      const imgRes = await fetch(url, { signal: AbortSignal.timeout(30_000) });
      if (!imgRes.ok) {
        return { ok: false, error: "Impossible de télécharger l'image générée" };
      }
      const arrayBuffer = await imgRes.arrayBuffer();
      return { ok: true, buffer: Buffer.from(arrayBuffer), mimeType: "image/png" };
    }

    return { ok: false, error: "Image OpenAI vide" };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Erreur réseau OpenAI Images";
    console.error("[OpenAI] images/generations failed:", message, error);
    return { ok: false, error: message };
  }
}
