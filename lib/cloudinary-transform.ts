const TRANSFORM_PRESETS = {
  hero: "e_improve,e_sharpen:60,q_auto:best,f_auto,c_fill,g_auto,w_1400,h_1400",
  studio: "e_improve,e_saturation:12,b_rgb:ffffff,c_pad,w_1400,h_1400,q_auto,f_auto",
  detail: "e_sharpen:80,e_contrast:18,c_fill,g_auto,w_1400,h_1400,q_auto,f_auto",
  lifestyle: "e_improve,e_vignette:20,c_fill,g_auto,w_1400,h_1400,q_auto,f_auto",
} as const;

export type ProductImageVariant = keyof typeof TRANSFORM_PRESETS;

export function cloudinaryTransform(url: string, transformation: string) {
  const marker = "/upload/";
  const index = url.indexOf(marker);
  if (index === -1) return url;
  return `${url.slice(0, index + marker.length)}${transformation}/${url.slice(index + marker.length)}`;
}

export function enhanceProductImageUrl(url: string, variant: ProductImageVariant = "hero") {
  return cloudinaryTransform(url, TRANSFORM_PRESETS[variant]);
}

/** Compression à l’affichage : WebP/AVIF auto, qualité auto, largeur limitée. */
export function displayImageUrl(url: string | null | undefined, width = 800) {
  if (!url) return url ?? "";
  if (!url.includes("res.cloudinary.com")) return url;
  return cloudinaryTransform(url, `f_auto,q_auto:good,c_limit,w_${width}`);
}
