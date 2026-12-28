import { callOpenAiChat, generateOpenAiImage, isOpenAiConfigured } from "@/lib/openai-client";
import { uploadBufferToCloudinary } from "@/lib/cloudinary-upload";
import { enhanceProductImageUrl } from "@/lib/cloudinary-transform";
import { slugify } from "@/lib/utils";
import { prisma } from "@/lib/prisma";

export type AiProductDraft = {
  title: string;
  description: string;
  price: number | null;
  promoPrice: number | null;
  sku: string | null;
  status: "sale" | "free" | "out_of_stock";
  allowNegotiation: boolean;
  categoryName: string | null;
  categoryId: string | null;
  featuredImageUrl: string;
  galleryImages: string[];
  sizes: string[];
  colors: string[];
};

function parseJsonObject(text: string): Record<string, unknown> | null {
  const trimmed = text.trim();
  const start = trimmed.indexOf("{");
  const end = trimmed.lastIndexOf("}");
  if (start === -1 || end === -1) return null;
  try {
    return JSON.parse(trimmed.slice(start, end + 1)) as Record<string, unknown>;
  } catch {
    return null;
  }
}

function asNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value) && value >= 0) return Math.round(value);
  if (typeof value === "string") {
    const n = Number(value.replace(/\s/g, "").replace(",", "."));
    if (Number.isFinite(n) && n >= 0) return Math.round(n);
  }
  return null;
}

function parseList(hint: string, labels: string[]) {
  for (const label of labels) {
    const match = hint.match(new RegExp(`${label}[^\\n(]*\\(([^)]+)\\)`, "i"));
    if (match?.[1]) {
      return match[1]
        .split(/[,;/]+/)
        .map((s) => s.trim())
        .filter(Boolean);
    }
  }
  return [];
}

function heuristicDraft(hint: string): Omit<AiProductDraft, "featuredImageUrl" | "galleryImages"> & {
  imagePrompts: string[];
} {
  const name = hint.trim().slice(0, 80) || "Produit premium";
  const amounts = Array.from(hint.matchAll(/(\d[\d\s]{2,})\s*(?:GNF|F)?/gi)).map((m) =>
    Number(m[1].replace(/\s/g, ""))
  );
  const price = amounts[0] && Number.isFinite(amounts[0]) ? amounts[0] : null;
  const promoPrice = amounts[1] && Number.isFinite(amounts[1]) ? amounts[1] : null;
  return {
    title: name,
    description: `${name} proposé sur Michevox. Qualité soignée, photo professionnelle et description claire pour rassurer vos clients. Idéal pour la vente en ligne avec paiement sécurisé et suivi de commande.`,
    price,
    promoPrice: promoPrice && price && promoPrice < price ? promoPrice : null,
    sku: `KP-${Date.now().toString(36).toUpperCase().slice(-8)}`,
    status: "sale",
    allowNegotiation: false,
    categoryName: null,
    categoryId: null,
    sizes: parseList(hint, ["tailles?", "sizes?"]),
    colors: parseList(hint, ["couleurs?", "colors?"]),
    imagePrompts: [],
  };
}

function asStringList(value: unknown, max = 20) {
  if (!Array.isArray(value)) return [];
  return value
    .filter((v): v is string => typeof v === "string")
    .map((v) => v.trim())
    .filter(Boolean)
    .slice(0, max);
}

async function analyzeProductImages(imageUrls: string[], hint: string) {
  if (!isOpenAiConfigured()) {
    return heuristicDraft(hint);
  }

  const result = await callOpenAiChat({
    model: "gpt-4o-mini",
    json: true,
    maxTokens: 900,
    temperature: 0.5,
    timeoutMs: 60_000,
    messages: [
      {
        role: "system",
        content:
          "Tu es un merchandiser e-commerce francophone pour Michevox (Guinée / Afrique de l'Ouest). Réponds uniquement en JSON.",
      },
      {
        role: "user",
        content: [
          {
            type: "text",
            text: `Analyse ces photos de produit et remplis une fiche vente attractive.
${hint ? `Indication commerçant (PRIORITAIRE pour prix, promo, tailles, couleurs) : ${hint}` : "Aucune indication texte : déduis tout depuis les images."}
Si le commerçant donne un prix, un prix promo, des tailles (M, L, XL, 42…) ou des couleurs, recopie-les exactement.
Réponds avec :
{
  "title": "nom commercial court",
  "description": "description vendeuse 120-180 mots, bénéfices, matières/usage, ton premium",
  "price": nombre en GNF estimé ou null,
  "promoPrice": nombre ou null,
  "sku": "SKU court",
  "status": "sale",
  "allowNegotiation": false,
  "categoryName": "catégorie simple",
  "sizes": ["M","L","XL"],
  "colors": ["rouge","bleu"],
  "imagePrompts": ["packshot studio fond blanc", "mise en situation lifestyle", "détail matière/close-up"]
}`,
          },
          ...imageUrls.slice(0, 4).map((url) => ({
            type: "image_url" as const,
            image_url: { url },
          })),
        ],
      },
    ],
  });

  if (!result.ok) {
    return heuristicDraft(hint);
  }

  const parsed = parseJsonObject(result.text);
  const fallback = heuristicDraft(hint);
  if (!parsed) return fallback;

  const prompts = Array.isArray(parsed.imagePrompts)
    ? parsed.imagePrompts.filter((p): p is string => typeof p === "string").slice(0, 3)
    : [];

  return {
    title: typeof parsed.title === "string" && parsed.title.trim() ? parsed.title.trim().slice(0, 90) : fallback.title,
    description:
      typeof parsed.description === "string" && parsed.description.trim()
        ? parsed.description.trim()
        : fallback.description,
    price: asNumber(parsed.price),
    promoPrice: asNumber(parsed.promoPrice),
    sku: typeof parsed.sku === "string" && parsed.sku.trim() ? parsed.sku.trim().slice(0, 32) : fallback.sku,
    status: "sale" as const,
    allowNegotiation: Boolean(parsed.allowNegotiation),
    categoryName:
      typeof parsed.categoryName === "string" && parsed.categoryName.trim()
        ? parsed.categoryName.trim().slice(0, 40)
        : null,
    categoryId: null,
    sizes: asStringList(parsed.sizes),
    colors: asStringList(parsed.colors, 12),
    imagePrompts: prompts,
  };
}

async function generateGalleryImages(title: string, description: string, prompts: string[], sourceUrls: string[]) {
  const defaultPrompts = [
    `Photographie e-commerce professionnelle, packshot studio, fond blanc propre, éclairage doux, produit : ${title}. Pas de texte, pas de logo.`,
    `Photo lifestyle naturelle, mise en situation du produit « ${title} », lumière du jour, composition premium. Pas de texte.`,
    `Gros plan matière et détails du produit « ${title} », netteté commerciale, fond neutre. Pas de texte.`,
  ];
  const usedPrompts = (prompts.length >= 3 ? prompts : defaultPrompts).slice(0, 3).map((prompt, index) => {
    const extra = description.slice(0, 180);
    return `${prompt}. Contexte : ${extra}. Style catalogue e-commerce Afrique de l'Ouest, haute qualité.`;
  });

  const generated: string[] = [];
  for (const prompt of usedPrompts) {
    const image = await generateOpenAiImage({ prompt });
    if (!image.ok) continue;
    try {
      const uploaded = await uploadBufferToCloudinary(image.buffer, image.mimeType, "michevox/products-ai");
      generated.push(uploaded.secureUrl);
    } catch (error) {
      console.error("[AI product] Cloudinary upload failed:", error);
    }
  }

  if (generated.length >= 3) return generated.slice(0, 3);

  const variants = ["studio", "detail", "lifestyle"] as const;
  for (let i = generated.length; i < 3; i += 1) {
    const source = sourceUrls[i % sourceUrls.length];
    generated.push(enhanceProductImageUrl(source, variants[i]));
  }
  return generated.slice(0, 3);
}

export async function generateProductDraftFromImages(input: {
  shopId: string;
  imageUrls: string[];
  hint?: string;
}): Promise<AiProductDraft> {
  const sourceUrls = input.imageUrls.filter(Boolean);
  if (sourceUrls.length === 0) {
    throw new Error("Ajoutez au moins une image du produit");
  }

  const analysis = await analyzeProductImages(sourceUrls, input.hint ?? "");
  const featuredImageUrl = enhanceProductImageUrl(sourceUrls[0], "hero");
  const galleryImages = await generateGalleryImages(
    analysis.title,
    analysis.description,
    analysis.imagePrompts,
    sourceUrls
  );

  let categoryId: string | null = null;
  if (analysis.categoryName) {
    const slug = slugify(analysis.categoryName) || "divers";
    const category = await prisma.shopCategory.upsert({
      where: { shopId_slug: { shopId: input.shopId, slug } },
      create: {
        shopId: input.shopId,
        name: analysis.categoryName,
        slug,
      },
      update: {},
    });
    categoryId = category.id;
  }

  return {
    title: analysis.title,
    description: analysis.description,
    price: analysis.price,
    promoPrice: analysis.promoPrice,
    sku: analysis.sku,
    status: analysis.status,
    allowNegotiation: analysis.allowNegotiation,
    categoryName: analysis.categoryName,
    categoryId,
    featuredImageUrl,
    galleryImages,
    sizes: analysis.sizes,
    colors: analysis.colors,
  };
}
