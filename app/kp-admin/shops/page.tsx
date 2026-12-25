"use client";

import { useEffect, useState } from "react";
import KpAdminLayout from "@/components/admin/KpAdminLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Store, Ban, CheckCircle, ExternalLink, Eye } from "lucide-react";
import Link from "next/link";
import { shopHostLabel, shopHref } from "@/lib/shop-url";
import { KP_ADMIN_BASE } from "@/components/admin/admin-nav";

type ShopRow = {
  id: string;
  name: string;
  slug: string;
  isPublished: boolean;
  isSuspended: boolean;
  isCertified?: boolean;
  suspendedReason: string | null;
  owner: { name: string; email: string };
  orderCount: number;
  productCount?: number;
  customerCount?: number;
  createdAt?: string;
  currency?: string;
  country?: string;
  wallet: { lockedBalance: number; availableBalance: number; currency: string } | null;
};

export default function KpAdminShopsPage() {
  const [rows, setRows] = useState<ShopRow[]>([]);
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState("");
  const [error, setError] = useState("");
  const [acting, setActing] = useState<string | null>(null);
  const [reason, setReason] = useState("");

  async function load() {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (filter) params.set("filter", filter);
    const res = await fetch(`/api/admin/shops?${params}`, { credentials: "include" });
    const d = await res.json();
    if (!res.ok) setError(d.error ?? "Erreur");
    else {
      setError("");
      setRows(d.shops ?? []);
    }
  }

  useEffect(() => {
    void load();
  }, [filter]);

  async function patchShop(id: string, action: string, suspendReason?: string) {
    setActing(id);
    const res = await fetch(`/api/admin/shops/${id}`, {
      method: "PATCH",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, reason: suspendReason }),
    });
    if (!res.ok) {
      const d = await res.json();
      setError(d.error ?? "Erreur");
    } else void load();
    setActing(null);
  }

  return (
    <KpAdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Store className="h-7 w-7 text-primary" />
            Boutiques
          </h1>
          <p className="text-muted-foreground mt-1">
            Suivez l&apos;activité des vendeurs, suspendez ou réactivez les boutiques.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Input
            placeholder="Rechercher nom, slug, email…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            className="max-w-xs"
          />
          <Button variant="outline" onClick={() => void load()}>
            Rechercher
          </Button>
          <select
            className="h-10 rounded-lg border px-3 text-sm bg-background"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          >
            <option value="">Toutes</option>
            <option value="suspended">Suspendues</option>
            <option value="published">Publiées</option>
            <option value="certified">Certifiées</option>
            <option value="draft">Brouillons</option>
          </select>
        </div>

        <Input
          placeholder="Motif de suspension (optionnel)"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          className="max-w-md"
        />

        {error && <p className="text-sm text-destructive">{error}</p>}

        {rows.length === 0 && !error && (
          <p className="text-sm text-muted-foreground">Aucune boutique pour ces critères.</p>
        )}

        <div className="space-y-3">
          {rows.map((s) => (
            <Card key={s.id}>
              <CardHeader className="py-3 px-4">
                <div className="flex flex-wrap justify-between gap-2">
                  <CardTitle className="text-base">
                    {s.name}{" "}
                    <span className="text-muted-foreground font-normal text-sm">{shopHostLabel(s.slug)}</span>
                  </CardTitle>
                  <div className="flex gap-2">
                    {s.isSuspended && <Badge variant="destructive">Suspendue</Badge>}
                    {s.isCertified && <Badge variant="info">Certifiée</Badge>}
                    {s.isPublished && !s.isSuspended && (
                      <Badge variant="success">Publiée</Badge>
                    )}
                  </div>
                </div>
                <p className="text-xs text-muted-foreground">
                  {s.owner.name} — {s.owner.email}
                  {s.createdAt
                    ? ` · créée le ${new Date(s.createdAt).toLocaleDateString("fr-FR")}`
                    : ""}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  {s.orderCount} commande(s) · {s.productCount ?? 0} produit(s) ·{" "}
                  {s.customerCount ?? 0} client(s)
                  {s.country ? ` · ${s.country}` : ""}
                </p>
                {s.wallet && (
                  <p className="text-xs mt-1">
                    <span className="text-amber-600 font-medium">
                      Escrow bloqué : {s.wallet.lockedBalance.toLocaleString("fr-FR")}{" "}
                      {s.wallet.currency}
                    </span>
                    {" · "}
                    Disponible : {s.wallet.availableBalance.toLocaleString("fr-FR")}
                  </p>
                )}
                {s.suspendedReason && (
                  <p className="text-xs text-destructive mt-1">Motif : {s.suspendedReason}</p>
                )}
              </CardHeader>
              <CardContent className="px-4 pb-4 flex flex-wrap gap-2">
                <Button size="sm" asChild>
                  <Link href={`${KP_ADMIN_BASE}/shops/${s.id}`}>
                    <Eye className="h-4 w-4 mr-1" />
                    Suivre
                  </Link>
                </Button>
                <Button size="sm" variant="outline" asChild>
                  <a href={shopHref(s.slug)} target="_blank" rel="noopener noreferrer">
                    <ExternalLink className="h-4 w-4 mr-1" />
                    Vitrine
                  </a>
                </Button>
                {!s.isSuspended ? (
                  <Button
                    size="sm"
                    variant="destructive"
                    loading={acting === s.id}
                    onClick={() => void patchShop(s.id, "suspend", reason)}
                  >
                    <Ban className="h-4 w-4 mr-1" />
                    Suspendre
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    variant="outline"
                    loading={acting === s.id}
                    onClick={() => void patchShop(s.id, "unsuspend")}
                  >
                    <CheckCircle className="h-4 w-4 mr-1" />
                    Lever suspension
                  </Button>
                )}
                {!s.isSuspended && (
                  <Button
                    size="sm"
                    variant="outline"
                    loading={acting === s.id}
                    onClick={() => void patchShop(s.id, s.isPublished ? "unpublish" : "publish")}
                  >
                    {s.isPublished ? "Dépublier" : "Publier"}
                  </Button>
                )}
                <Button
                  size="sm"
                  variant="outline"
                  loading={acting === s.id}
                  onClick={() =>
                    void patchShop(s.id, s.isCertified ? "revoke_certification" : "certify")
                  }
                >
                  {s.isCertified ? "Retirer certification" : "Certifier"}
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </KpAdminLayout>
  );
}
