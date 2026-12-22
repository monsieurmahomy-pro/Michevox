/** Lit le corps JSON d'une réponse API et extrait un message d'erreur lisible. */
export async function readApiError(
  res: Response,
  fallback = "Une erreur est survenue"
): Promise<string> {
  const text = await res.text();
  if (!text) {
    return `${fallback} (HTTP ${res.status})`;
  }
  try {
    const data = JSON.parse(text) as { error?: string; message?: string };
    return data.error ?? data.message ?? fallback;
  } catch {
    const snippet = text.replace(/<[^>]+>/g, " ").trim().slice(0, 200);
    return snippet || `${fallback} (HTTP ${res.status})`;
  }
}
