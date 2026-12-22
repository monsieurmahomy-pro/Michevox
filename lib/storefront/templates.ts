export const TEMPLATE_PRICE_GNF = 45_000;

export const ALLOWED_TEMPLATE_IDS = ["classic", "luxe-noir", "prestige-gold"] as const;

export type StorefrontTemplateId = (typeof ALLOWED_TEMPLATE_IDS)[number];

export type StorefrontCartStyle = "drawer-right";

export type StorefrontTemplateMeta = {
  id: StorefrontTemplateId;
  name: string;
  tagline: string;
  description: string;
  priceGnf: number;
  isFree: boolean;
  cartStyle: StorefrontCartStyle;
  defaultTheme: {
    themeColor: string;
    themeFont: string;
    headerLayout: "default" | "centered" | "minimal";
  };
  previewGradient: string;
  previewAccent: string;
};

export const STOREFRONT_TEMPLATES: StorefrontTemplateMeta[] = [
  {
    id: "classic",
    name: "Classique Michevox",
    tagline: "Votre design actuel",
    description: "Layout équilibré, hero bannière et grille produits — inclus gratuitement.",
    priceGnf: 0,
    isFree: true,
    cartStyle: "drawer-right",
    defaultTheme: {
      themeColor: "#25D366",
      themeFont: "Inter",
      headerLayout: "default",
    },
    previewGradient: "from-emerald-400/30 to-teal-600/20",
    previewAccent: "#25D366",
  },
  {
    id: "luxe-noir",
    name: "Luxe Noir",
    tagline: "Sombre & élégant",
    description: "Fond noir profond, accents dorés et cartes premium.",
    priceGnf: TEMPLATE_PRICE_GNF,
    isFree: false,
    cartStyle: "drawer-right",
    defaultTheme: {
      themeColor: "#d4af37",
      themeFont: "Georgia",
      headerLayout: "centered",
    },
    previewGradient: "from-zinc-900 to-amber-900/40",
    previewAccent: "#d4af37",
  },
  {
    id: "prestige-gold",
    name: "Prestige Gold",
    tagline: "Haute couture digitale",
    description: "Glassmorphism, dégradés luxe et finitions soignées.",
    priceGnf: TEMPLATE_PRICE_GNF,
    isFree: false,
    cartStyle: "drawer-right",
    defaultTheme: {
      themeColor: "#a16207",
      themeFont: "Inter",
      headerLayout: "centered",
    },
    previewGradient: "from-amber-200 via-yellow-100 to-amber-600/40",
    previewAccent: "#a16207",
  },
];

export function isAllowedTemplateId(id: string): id is StorefrontTemplateId {
  return (ALLOWED_TEMPLATE_IDS as readonly string[]).includes(id);
}

/** Ramène les anciens modèles supprimés vers Classique. */
export function normalizeStorefrontTemplateId(id: string | null | undefined): StorefrontTemplateId {
  if (id && isAllowedTemplateId(id)) return id;
  return "classic";
}

export function getTemplateById(id: string): StorefrontTemplateMeta | undefined {
  const normalized = normalizeStorefrontTemplateId(id);
  return STOREFRONT_TEMPLATES.find((t) => t.id === normalized);
}

export function isPaidTemplate(id: string): boolean {
  const t = getTemplateById(id);
  return Boolean(t && !t.isFree);
}

export function formatTemplatePrice(priceGnf: number): string {
  if (priceGnf === 0) return "Gratuit";
  return `${priceGnf.toLocaleString("fr-FR")} GNF`;
}
