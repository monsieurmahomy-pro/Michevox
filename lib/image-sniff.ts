const ALLOWED = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);

export function sniffImageMime(bytes: Uint8Array): string | null {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return "image/jpeg";
  }
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47
  ) {
    return "image/png";
  }
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return "image/webp";
  }
  if (bytes.length >= 6 && bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46) {
    return "image/gif";
  }
  return null;
}

export function isAllowedImageBytes(bytes: Uint8Array, declaredMime?: string) {
  const sniffed = sniffImageMime(bytes);
  if (!sniffed || !ALLOWED.has(sniffed)) return false;
  if (declaredMime && declaredMime !== sniffed) {
    const jpegAlias = declaredMime === "image/jpg" && sniffed === "image/jpeg";
    if (!jpegAlias) return false;
  }
  return true;
}
