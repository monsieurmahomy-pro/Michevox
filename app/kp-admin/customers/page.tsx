"use client";

import { useEffect, useState } from "react";
import KpAdminLayout from "@/components/admin/KpAdminLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Users } from "lucide-react";

type CustomerRow = {
  id: string;
  registeredAt: string;
  orderCount: number;
  user: { name: string; email: string; phone: string | null };
  shop: { id: string; name: string; slug: string };
  contact: { stage: string; source: string; city: string | null };
};

type ShopOption = { id: string; name: string; slug: string };

export default function KpAdminCustomersPage() {
  const [rows, setRows] = useState<CustomerRow[]>([]);
  const [shops, setShops] = useState<ShopOption[]>([]);
  const [shopId, setShopId] = useState("");
  const [q, setQ] = useState("");
  const [error, setError] = useState("");

  async function load() {
    const params = new URLSearchParams();
    if (shopId) params.set("shopId", shopId);
    if (q) params.set("q", q);
    const res = await fetch(`/api/admin/customers?${params}`, { credentials: "include" });
    const d = await res.json();
    if (!res.ok) setError(d.error ?? "Erreur");
    else {
      setError("");
      setRows(d.customers ?? []);
      setShops(d.shops ?? []);
    }
  }

  useEffect(() => {
    void load();
  }, [shopId]);

  return (
    <KpAdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Users className="h-7 w-7 text-primary" />
            Clients plateforme
          </h1>
          <p className="text-muted-foreground mt-1">
            Tous les acheteurs inscrits sur les vitrines, filtrables par boutique.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <select
            className="h-10 rounded-lg border px-3 text-sm bg-background"
            value={shopId}
            onChange={(e) => setShopId(e.target.value)}
          >
            <option value="">Toutes les boutiques</option>
            {shops.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
          <Input
            placeholder="Rechercher nom, email, téléphone…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            className="max-w-xs"
          />
          <Button variant="outline" onClick={() => void load()}>
            Rechercher
          </Button>
        </div>

        {error && <p className="text-sm text-destructive">{error}</p>}

        <div className="space-y-2">
          {rows.map((c) => (
            <Card key={c.id}>
              <CardContent className="p-4 flex flex-wrap justify-between gap-3">
                <div>
                  <p className="font-medium">{c.user.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {c.user.email} {c.user.phone ? `· ${c.user.phone}` : ""}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Boutique : {c.shop.name} — inscrit le{" "}
                    {new Date(c.registeredAt).toLocaleDateString("fr-FR")}
                  </p>
                </div>
                <div className="text-right space-y-1">
                  <Badge variant="secondary">CRM : {c.contact.stage}</Badge>
                  <p className="text-xs text-muted-foreground">{c.orderCount} commande(s)</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </KpAdminLayout>
  );
}
