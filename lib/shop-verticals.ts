export const SHOP_BUSINESS_CATEGORIES = [
  "fashion",
  "shoes",
  "beauty",
  "electronics",
  "food",
  "home",
  "services",
  "other",
] as const;

export type ShopBusinessCategory = (typeof SHOP_BUSINESS_CATEGORIES)[number];

export const SHOP_BUSINESS_CATEGORY_LABELS: Record<ShopBusinessCategory, string> = {
  fashion: "Mode & vêtements",
  shoes: "Chaussures",
  beauty: "Beauté & cosmétique",
  electronics: "Électronique",
  food: "Alimentation",
  home: "Maison & déco",
  services: "Services",
  other: "Autre",
};

export const SIZE_PRESETS: Record<string, string[]> = {
  fashion: ["XS", "S", "M", "L", "XL", "XXL"],
  shoes: ["36", "37", "38", "39", "40", "41", "42", "43", "44", "45"],
};

export function sizePresetsForCategory(category: string | null | undefined) {
  if (!category) return SIZE_PRESETS.fashion;
  return SIZE_PRESETS[category] ?? [];
}

export function prospectingAngle(category: string | null | undefined) {
  switch (category) {
    case "fashion":
      return "collections vêtements, tailles et coupes actuelles";
    case "shoes":
      return "chaussures et pointures";
    case "beauty":
      return "soins, maquillage et nouveautés beauté";
    case "electronics":
      return "appareils, accessoires et stock limité";
    case "food":
      return "produits frais et commandes du jour";
    case "home":
      return "déco et articles maison";
    case "services":
      return "prestations et créneaux disponibles";
    default:
      return "offres et nouveautés de la boutique";
  }
}
