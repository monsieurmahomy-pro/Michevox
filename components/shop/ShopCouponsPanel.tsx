"use client";

import { useEffect, useState } from "react";
import { Plus, Trash2, TicketPercent } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";

type Coupon = {
  id: string;
  code: string;
  discountType: string;
  discountValue: number;
  minAmount: number | null;
  maxUses: number | null;
  usedCount: number;
  isActive: boolean;
  firstOrderOnly: boolean;
  expiresAt: string | null;
};

export default function ShopCouponsPanel({ shopId }: { shopId: string }) {
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [code, setCode] = useState("BIENVENUE10");
  const [discountType, setDiscountType] = useState<"percentage" | "fixed">("percentage");
  const [discountValue, setDiscountValue] = useState("10");
  const [firstOrderOnly, setFirstOrderOnly] = useState(true);
  const [error, setError] = useState("");

  async function load() {
    const res = await fetch(`/api/shop/coupons?shopId=${encodeURIComponent(shopId)}`);
    const data = await res.json();
    setCoupons(data.coupons ?? []);
  }

  useEffect(() => {
    void load();
  }, [shopId]);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const res = await fetch("/api/shop/coupons", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        shopId,
        code,
        discountType,
        discountValue: Number(discountValue),
        firstOrderOnly,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error ?? "Impossible de créer le code");
      return;
    }
    setCode("");
    await load();
  }

  async function toggle(id: string, isActive: boolean) {
    await fetch(`/api/shop/coupons/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive }),
    });
    await load();
  }

  async function remove(id: string) {
    await fetch(`/api/shop/coupons/${id}`, { method: "DELETE" });
    await load();
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        Un code <strong>BIENVENUE10</strong> (−10 % sur la 1re commande) est créé automatiquement
        pour chaque nouvelle boutique. Partagez-le dans vos stories WhatsApp.
      </p>
      <form onSubmit={(e) => void create(e)} className="flex flex-wrap gap-2 items-end">
        <div>
          <label className="text-xs font-medium">Code</label>
          <Input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} required />
        </div>
        <div>
          <label className="text-xs font-medium">Type</label>
          <select
            className="flex h-10 rounded-lg border bg-background px-3 text-sm"
            value={discountType}
            onChange={(e) => setDiscountType(e.target.value as "percentage" | "fixed")}
          >
            <option value="percentage">Pourcentage</option>
            <option value="fixed">Montant fixe</option>
          </select>
        </div>
        <div className="w-28">
          <label className="text-xs font-medium">Valeur</label>
          <Input
            type="number"
            min={1}
            value={discountValue}
            onChange={(e) => setDiscountValue(e.target.value)}
            required
          />
        </div>
        <label className="flex items-center gap-2 text-sm pb-2">
          <input
            type="checkbox"
            checked={firstOrderOnly}
            onChange={(e) => setFirstOrderOnly(e.target.checked)}
          />
          1re commande
        </label>
        <Button type="submit">
          <Plus className="h-4 w-4 mr-1" />
          Créer
        </Button>
      </form>
      {error && <p className="text-sm text-destructive">{error}</p>}

      {coupons.length === 0 ? (
        <EmptyState icon={TicketPercent} title="Aucun code promo" description="Créez un code pour booster la première commande." />
      ) : (
        <div className="grid gap-3">
          {coupons.map((c) => (
            <Card key={c.id}>
              <CardContent className="p-4 flex items-center justify-between gap-3">
                <div>
                  <p className="font-mono font-semibold">{c.code}</p>
                  <p className="text-xs text-muted-foreground">
                    {c.discountType === "percentage" ? `−${c.discountValue} %` : `−${c.discountValue}`}
                    {c.firstOrderOnly ? " · première commande" : ""}
                    {` · utilisé ${c.usedCount}${c.maxUses ? `/${c.maxUses}` : ""} fois`}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={c.isActive ? "success" : "secondary"}>
                    {c.isActive ? "Actif" : "Off"}
                  </Badge>
                  <Button size="sm" variant="outline" onClick={() => void toggle(c.id, !c.isActive)}>
                    {c.isActive ? "Désactiver" : "Activer"}
                  </Button>
                  <Button size="icon-sm" variant="ghost" onClick={() => void remove(c.id)}>
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
