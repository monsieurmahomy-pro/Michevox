import {
  ArrowRightLeft,
  Banknote,
  LayoutDashboard,
  Lock,
  ShoppingBag,
  Store,
  Users,
} from "lucide-react";

export const KP_ADMIN_BASE = "/kp-admin";

export const adminNavItems = [
  { href: KP_ADMIN_BASE, icon: LayoutDashboard, label: "Vue d'ensemble", exact: true },
  { href: `${KP_ADMIN_BASE}/shops`, icon: Store, label: "Boutiques" },
  { href: `${KP_ADMIN_BASE}/customers`, icon: Users, label: "Clients" },
  { href: `${KP_ADMIN_BASE}/orders`, icon: ShoppingBag, label: "Commandes" },
  { href: `${KP_ADMIN_BASE}/escrow`, icon: Lock, label: "Escrow & ventes" },
  { href: `${KP_ADMIN_BASE}/transactions`, icon: ArrowRightLeft, label: "Transactions" },
  { href: `${KP_ADMIN_BASE}/refunds`, icon: Banknote, label: "Remboursements" },
  { href: `${KP_ADMIN_BASE}/withdrawals`, icon: Banknote, label: "Retraits" },
];
