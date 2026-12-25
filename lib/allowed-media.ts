const ALLOWED_IMAGE_HOSTS = new Set(["res.cloudinary.com"]);

export function isAllowedMediaUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "https:") return false;
    return ALLOWED_IMAGE_HOSTS.has(parsed.hostname.toLowerCase());
  } catch {
    return false;
  }
}

export function optionalHttpsMediaUrl(url: string | null | undefined) {
  const value = url?.trim() ?? "";
  if (!value) return true;
  return isAllowedMediaUrl(value);
}
