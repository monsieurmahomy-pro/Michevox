"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import KpAdminLayout from "@/components/admin/KpAdminLayout";
import { KP_ADMIN_BASE } from "@/components/admin/admin-nav";
import { hasPlatformPermission, type PlatformAdminPermission } from "@/lib/platform-admin";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Shield,
  Lock,
  Banknote,
  Store,
  Package,
  ArrowRightLeft,
  ShoppingBag,
  Users,
} from "lucide-react";

type Stats = {
  heldEscrowCount: number;
  pendingWithdrawals: number;
  suspendedShops: number;
  deliveryConfirmedHeld: number;
  totalShops: number;
  publishedShops?: number;
  totalCustomers?: number;
  paidOrdersToday: number;
};

export default function KpAdminHubPage() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [platformWallet, setPlatformWallet] = useState<{
    lockedBalance: number;
    availableBalance: number;
    currency: string;
  } | null>(null);
  const [error, setError] = useState("");
  const [adminPermissions, setAdminPermissions] = useState<string | null>("all");

  useEffect(() => {
    void fetch("/api/auth/me", { credentials: "include" })
      .then((r) => r.json())
      .then((d: { user?: { adminPermissions?: string | null } }) => {
        setAdminPermissions(d.user?.adminPermissions ?? null);
      });
    void fetch("/api/admin/overview", { credentials: "include" })
      .then((r) => r.json())
      .then((d: { stats?: Stats; error?: string }) => {
        if (d.stats) setStats(d.stats);
        else setError(d.error ?? "Accès refusé");
      });
    void fetch("/api/admin/wallet", { credentials: "include" })
      .then((r) => r.json())
      .then((d: { wallet?: { lockedBalance: number; availableBalance: number; currency: string } }) => {
        if (d.wallet) setPlatformWallet(d.wallet);
      });
  }, []);

  const links: {
    href: string;
    icon: typeof Shield;
    title: string;
    desc: string;
    badge?: number;
    permission: PlatformAdminPermission;
  }[] = [
    {
      href: `${KP_ADMIN_BASE}/escrow`,
      icon: Lock,
      title: "Escrow & livraisons",
      desc: "Confirmer les ventes et débloquer les wallets vendeurs",
      badge: stats?.heldEscrowCount,
      permission: "escrow" as const,
    },
    {
      href: `${KP_ADMIN_BASE}/orders`,
      icon: ShoppingBag,
      title: "Commandes",
      desc: "Suivi des ventes et confirmations clients",
      permission: "orders" as const,
    },
    {
      href: `${KP_ADMIN_BASE}/transactions`,
      icon: ArrowRightLeft,
      title: "Transactions",
      desc: "Journal financier de la plateforme",
      permission: "transactions" as const,
    },
    {
      href: `${KP_ADMIN_BASE}/shops`,
      icon: Store,
      title: "Boutiques",
      desc: "Suivre chaque vendeur, CA, clients, suspension",
      badge: stats?.suspendedShops,
      permission: "shops" as const,
    },
    {
      href: `${KP_ADMIN_BASE}/customers`,
      icon: Users,
      title: "Clients",
      desc: "Acheteurs inscrits — recherche et suppression",
      permission: "customers" as const,
    },
    {
      href: `${KP_ADMIN_BASE}/staff`,
      icon: Shield,
      title: "Équipe admin",
      desc: "Créer des administrateurs aux droits limités",
      permission: "staff" as const,
    },
    {
      href: `${KP_ADMIN_BASE}/withdrawals`,
      icon: Banknote,
      title: "Retraits",
      desc: "Approuver les demandes de retrait",
      badge: stats?.pendingWithdrawals,
      permission: "withdrawals" as const,
    },
  ];

  const visibleLinks = useMemo(
    () => links.filter((l) => hasPlatformPermission(adminPermissions, l.permission)),
    [adminPermissions, stats]
  );

  return (
    <KpAdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Shield className="h-7 w-7 text-primary" />
            Centre d&apos;administration
          </h1>
          <p className="text-muted-foreground mt-1">
            Suivez l&apos;activité des boutiques, confirmez les ventes et gérez les transactions Michevox.
          </p>
        </div>

        {error && (
          <p className="text-sm text-destructive bg-destructive/10 p-3 rounded-lg">{error}</p>
        )}

        {stats && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardContent className="p-4">
                <p className="text-xs text-muted-foreground">Boutiques actives</p>
                <p className="text-2xl font-bold">{stats.publishedShops ?? stats.totalShops}</p>
                <p className="text-xs text-muted-foreground mt-1">
                  {stats.totalShops} au total
                  {stats.totalCustomers != null ? ` · ${stats.totalCustomers} clients` : ""}
                </p>
              </CardContent>
            </Card>
            {platformWallet && (
              <Card>
                <CardContent className="p-4">
                  <p className="text-xs text-muted-foreground">Commission (bloquée)</p>
                  <p className="text-2xl font-bold text-amber-600">
                    {platformWallet.lockedBalance.toLocaleString("fr-FR")}{" "}
                    {platformWallet.currency}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Disponible : {platformWallet.availableBalance.toLocaleString("fr-FR")}
                  </p>
                </CardContent>
              </Card>
            )}
            <Card>
              <CardContent className="p-4">
                <p className="text-xs text-muted-foreground">Escrow en attente</p>
                <p className="text-2xl font-bold text-amber-600">{stats.heldEscrowCount}</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <p className="text-xs text-muted-foreground">Ventes payées aujourd&apos;hui</p>
                <p className="text-2xl font-bold">{stats.paidOrdersToday}</p>
              </CardContent>
            </Card>
          </div>
        )}

        <div className="grid gap-4 md:grid-cols-2">
          {visibleLinks.map((l) => {
            const Icon = l.icon;
            return (
              <Link key={l.href} href={l.href}>
                <Card className="hover:shadow-md transition-shadow h-full">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-base flex items-center gap-2">
                      <Icon className="h-5 w-5 text-primary" />
                      {l.title}
                      {l.badge !== undefined && l.badge > 0 && (
                        <span className="ml-auto text-xs bg-destructive text-destructive-foreground px-2 py-0.5 rounded-full">
                          {l.badge}
                        </span>
                      )}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground">{l.desc}</p>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>

        <Card className="border-primary/20 bg-primary/5">
          <CardContent className="p-4 flex items-start gap-3">
            <Package className="h-5 w-5 text-primary shrink-0 mt-0.5" />
            <p className="text-sm text-muted-foreground">
              Conakry : 3 jours pour confirmation client ; intérieur : 7 jours. Passé ce délai,
              les fonds sont libérés automatiquement vers le vendeur.
            </p>
          </CardContent>
        </Card>
      </div>
    </KpAdminLayout>
  );
}
