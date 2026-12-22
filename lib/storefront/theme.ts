export type ThemeConfig = {
  cardRadius?: "sm" | "md" | "lg" | "xl";
  heroStyle?: "banner" | "split" | "minimal";
  showTrustBadges?: boolean;
};

export function parseThemeConfig(raw: string | null | undefined): ThemeConfig {
  if (!raw?.trim()) return {};
  try {
    const parsed = JSON.parse(raw) as ThemeConfig;
    return typeof parsed === "object" && parsed !== null ? parsed : {};
  } catch {
    return {};
  }
}

export function stringifyThemeConfig(config: ThemeConfig): string | null {
  if (!Object.keys(config).length) return null;
  return JSON.stringify(config);
}
