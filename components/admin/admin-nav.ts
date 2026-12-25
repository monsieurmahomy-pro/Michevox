import {
  ArrowRightLeft,
  Banknote,
  LayoutDashboard,
  Lock,
  ShoppingBag,
  Store,
  Users,
  Shield,
} from "lucide-react";
import type { PlatformAdminPermission } from "@/lib/platform-admin";

export const KP_ADMIN_BASE = "/kp-admin";

export const adminNavItems: {
  href: string;
  icon: typeof LayoutDashboard;
  label: string;
  exact?: boolean;
  permission: PlatformAdminPermission;
}[] = [
  { href: KP_ADMIN_BASE, icon: LayoutDashboard, label: "Vue d'ensemble", exact: true, permission: "overview" },
  { href: `${KP_ADMIN_BASE}/shops`, icon: Store, label: "Boutiques", permission: "shops" },
  { href: `${KP_ADMIN_BASE}/customers`, icon: Users, label: "Clients", permission: "customers" },
  { href: `${KP_ADMIN_BASE}/orders`, icon: ShoppingBag, label: "Commandes", permission: "orders" },
  { href: `${KP_ADMIN_BASE}/escrow`, icon: Lock, label: "Escrow & ventes", permission: "escrow" },
  { href: `${KP_ADMIN_BASE}/transactions`, icon: ArrowRightLeft, label: "Transactions", permission: "transactions" },
  { href: `${KP_ADMIN_BASE}/refunds`, icon: Banknote, label: "Remboursements", permission: "refunds" },
  { href: `${KP_ADMIN_BASE}/withdrawals`, icon: Banknote, label: "Retraits", permission: "withdrawals" },
  { href: `${KP_ADMIN_BASE}/staff`, icon: Shield, label: "Équipe admin", permission: "staff" },
];
