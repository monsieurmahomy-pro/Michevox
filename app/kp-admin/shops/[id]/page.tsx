"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import KpAdminLayout from "@/components/admin/KpAdminLayout";
import { KP_ADMIN_BASE } from "@/components/admin/admin-nav";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Ban, CheckCircle, ExternalLink, Store } from "lucide-react";
import { shopHostLabel, shopHref } from "@/lib/shop-url";
import { formatCurrency } from "@/lib/utils";

type ShopDetail = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  isPublished: boolean;
  isSuspended: boolean;
  isCertified: boolean;
  suspendedReason: string | null;
  createdAt: string;
  country: string;
  currency: string;
  owner: { name: string; email: string; phone: string | null; isActive: boolean };
  wallet: { lockedBalance: number; availableBalance: number; currency: string } | null;
  orderCount: number;
  productCount: number;
  customerCount: number;
  paidOrderCount: number;
  gmvPaid: number;
};

type OrderRow = {
  id: string;
  customerName: string;
  totalAmount: number;
  currency: string;
  status: string;
  paymentStatus: string;
  createdAt: string;
};

type ProductRow = {
  id: string;
  title: string;
  price: number | null;
  status: string;
  isPublished: boolean;
  stock: number | null;
};

export default function KpAdminShopDetailPage() {
  const params = useParams<{ id: string }>();
  const [shop, setShop] = useState<ShopDetail | null>(null);
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [products, setProducts] = useState<ProductRow[]>([]);
  const [error, setError] = useState("");
  const [acting, setActing] = useState(false);

  async function load() {
    const res = await fetch(`/api/admin/shops/${params.id}`, { credentials: "include" });
    const d = await res.json();
    if (!res.ok) {
      setError(d.error ?? "Erreur");
      return;
    }
    setShop(d.shop);
    setOrders(d.recentOrders ?? []);
    setProducts(d.products ?? []);
  }

  useEffect(() => {
    void load();
  }, [params.id]);

  async function patch(action: string) {
    setActing(true);
    const res = await fetch(`/api/admin/shops/${params.id}`, {
      method: "PATCH",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    setActing(false);
    if (!res.ok) {
      const d = await res.json();
      setError(d.error ?? "Erreur");
      return;
    }
    void load();
  }

  return (
    <KpAdminLayout>
      <div className="space-y-6">
        <Link
          href={`${KP_ADMIN_BASE}/shops`}
          className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Toutes les boutiques
        </Link>

        {error && <p className="text-sm text-destructive">{error}</p>}
        {!shop ? (
          <p className="text-sm text-muted-foreground">Chargement…</p>
        ) : (
          <>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h1 className="text-2xl font-bold flex items-center gap-2">
                  <Store className="h-7 w-7 text-primary" />
                  {shop.name}
                </h1>
                <p className="text-muted-foreground text-sm mt-1">{shopHostLabel(shop.slug)}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                {shop.isSuspended && <Badge variant="destructive">Suspendue</Badge>}
                {shop.isCertified && <Badge variant="info">Certifiée</Badge>}
                {shop.isPublished && !shop.isSuspended && <Badge variant="success">En ligne</Badge>}
                {!shop.isPublished && !shop.isSuspended && <Badge variant="secondary">Brouillon</Badge>}
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <Card>
                <CardContent className="p-4">
                  <p className="text-xs text-muted-foreground">CA encaissé</p>
                  <p className="text-xl font-bold">{formatCurrency(shop.gmvPaid, shop.currency)}</p>
                  <p className="text-xs text-muted-foreground">{shop.paidOrderCount} vente(s) payée(s)</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4">
                  <p className="text-xs text-muted-foreground">Commandes</p>
                  <p className="text-xl font-bold">{shop.orderCount}</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4">
                  <p className="text-xs text-muted-foreground">Produits</p>
                  <p className="text-xl font-bold">{shop.productCount}</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4">
                  <p className="text-xs text-muted-foreground">Clients</p>
                  <p className="text-xl font-bold">{shop.customerCount}</p>
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardHeader className="py-3">
                <CardTitle className="text-base">Vendeur</CardTitle>
              </CardHeader>
              <CardContent className="text-sm space-y-1">
                <p className="font-medium">{shop.owner.name}</p>
                <p className="text-muted-foreground">{shop.owner.email}</p>
                {shop.owner.phone && <p className="text-muted-foreground">{shop.owner.phone}</p>}
                <p className="text-xs text-muted-foreground">
                  Pays {shop.country} · créée le {new Date(shop.createdAt).toLocaleDateString("fr-FR")}
                </p>
                {shop.wallet && (
                  <p className="text-xs mt-2">
                    Wallet : {shop.wallet.availableBalance.toLocaleString("fr-FR")} dispo ·{" "}
                    {shop.wallet.lockedBalance.toLocaleString("fr-FR")} escrow ({shop.wallet.currency})
                  </p>
                )}
                {shop.suspendedReason && (
                  <p className="text-xs text-destructive">Motif suspension : {shop.suspendedReason}</p>
                )}
                <div className="flex flex-wrap gap-2 pt-3">
                  <Button size="sm" variant="outline" asChild>
                    <a href={shopHref(shop.slug)} target="_blank" rel="noopener noreferrer">
                      <ExternalLink className="h-4 w-4 mr-1" />
                      Ouvrir la vitrine
                    </a>
                  </Button>
                  {!shop.isSuspended ? (
                    <Button size="sm" variant="destructive" loading={acting} onClick={() => void patch("suspend")}>
                      <Ban className="h-4 w-4 mr-1" />
                      Suspendre
                    </Button>
                  ) : (
                    <Button size="sm" variant="outline" loading={acting} onClick={() => void patch("unsuspend")}>
                      <CheckCircle className="h-4 w-4 mr-1" />
                      Lever la suspension
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>

            <div className="grid gap-4 lg:grid-cols-2">
              <Card>
                <CardHeader className="py-3">
                  <CardTitle className="text-base">Dernières commandes</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {orders.length === 0 ? (
                    <p className="text-sm text-muted-foreground">Aucune commande.</p>
                  ) : (
                    orders.map((o) => (
                      <div key={o.id} className="flex justify-between gap-2 text-sm border-b last:border-0 pb-2">
                        <div>
                          <p className="font-medium">{o.customerName}</p>
                          <p className="text-xs text-muted-foreground">
                            {new Date(o.createdAt).toLocaleString("fr-FR")} · {o.status} / {o.paymentStatus}
                          </p>
                        </div>
                        <p className="font-semibold">{formatCurrency(o.totalAmount, o.currency)}</p>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="py-3">
                  <CardTitle className="text-base">Produits</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {products.length === 0 ? (
                    <p className="text-sm text-muted-foreground">Aucun produit.</p>
                  ) : (
                    products.map((p) => (
                      <div key={p.id} className="flex justify-between gap-2 text-sm border-b last:border-0 pb-2">
                        <div>
                          <p className="font-medium">{p.title}</p>
                          <p className="text-xs text-muted-foreground">
                            {p.isPublished ? "Publié" : "Brouillon"} · {p.status}
                            {p.stock != null ? ` · stock ${p.stock}` : ""}
                          </p>
                        </div>
                        <p>{p.price != null ? formatCurrency(p.price, shop.currency) : "—"}</p>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>
            </div>
          </>
        )}
      </div>
    </KpAdminLayout>
  );
}
