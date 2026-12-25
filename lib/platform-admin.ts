export const PLATFORM_ADMIN_PERMISSIONS = [
  "overview",
  "shops",
  "customers",
  "orders",
  "escrow",
  "transactions",
  "refunds",
  "withdrawals",
  "staff",
] as const;

export type PlatformAdminPermission = (typeof PLATFORM_ADMIN_PERMISSIONS)[number];

export const PLATFORM_ADMIN_PERMISSION_LABELS: Record<PlatformAdminPermission, string> = {
  overview: "Vue d'ensemble",
  shops: "Boutiques",
  customers: "Clients",
  orders: "Commandes",
  escrow: "Escrow & ventes",
  transactions: "Transactions",
  refunds: "Remboursements",
  withdrawals: "Retraits",
  staff: "Équipe admin",
};

export function parseAdminPermissions(raw: string | null | undefined): string[] {
  if (!raw || raw === "all") return ["all"];
  return raw
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean);
}

export function isSuperPlatformAdmin(raw: string | null | undefined) {
  return !raw || raw === "all";
}

export function hasPlatformPermission(
  raw: string | null | undefined,
  key: PlatformAdminPermission
) {
  const perms = parseAdminPermissions(raw);
  return perms.includes("all") || perms.includes(key);
}

export function serializeAdminPermissions(keys: string[], fullAccess: boolean) {
  if (fullAccess) return "all";
  const allowed = new Set<string>(PLATFORM_ADMIN_PERMISSIONS);
  const cleaned = keys.filter((k) => allowed.has(k));
  return cleaned.join(",") || "overview";
}
