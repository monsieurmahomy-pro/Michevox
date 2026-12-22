"use client";

import { useEffect, useState } from "react";
import DashboardLayout from "@/components/dashboard/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/empty-state";
import { formatCurrency } from "@/lib/utils";
import { Wallet, Clock, Lock, Banknote, Store } from "lucide-react";

type WalletData = {
  availableBalance: number;
  pendingBalance: number;
  lockedBalance: number;
  currency: string;
};

export default function WalletPage() {
  const [shopId, setShopId] = useState("");
  const [shops, setShops] = useState<{ id: string; name: string }[]>([]);
  const [wallet, setWallet] = useState<WalletData | null>(null);
  const [withdrawAmount, setWithdrawAmount] = useState("");
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    void fetch("/api/shop", { credentials: "include" })
      .then((r) => r.json())
      .then((d: { shops?: { id: string; name: string }[] }) => {
        const list = d.shops ?? [];
        setShops(list);
        if (list[0]) setShopId(list[0].id);
      });
  }, []);

  useEffect(() => {
    if (!shopId) return;
    setLoading(true);
    void fetch(`/api/wallet?shopId=${encodeURIComponent(shopId)}`, {
      credentials: "include",
    })
      .then((r) => r.json())
      .then((d: { wallet?: WalletData }) => setWallet(d.wallet ?? null))
      .finally(() => setLoading(false));
  }, [shopId]);

  async function requestWithdraw() {
    setMsg("");
    const amount = Number(withdrawAmount);
    if (!amount) return;
    const res = await fetch("/api/wallet/withdrawals", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ shopId, amount }),
    });
    const d = await res.json();
    if (res.ok) {
      setMsg("Demande de retrait enregistrée.");
      setWithdrawAmount("");
      void fetch(`/api/wallet?shopId=${shopId}`, { credentials: "include" })
        .then((r) => r.json())
        .then((x: { wallet?: WalletData }) => setWallet(x.wallet ?? null));
    } else {
      setMsg(d.error ?? "Erreur");
    }
  }

  return (
    <DashboardLayout>
      <div className="space-y-6 max-w-4xl">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Wallet className="h-7 w-7 text-primary" />
            Wallet vendeur
          </h1>
          <p className="text-muted-foreground mt-1">
            Accès plateforme gratuit. Commission Michevox de 5&nbsp;% sur chaque vente en ligne.
            Les ventes payées restent <strong>bloquées</strong> jusqu&apos;à validation par
            l&apos;admin Michevox, ou libération automatique après le délai client (3 j Conakry /
            7 j intérieur).
          </p>
        </div>

        {shops.length > 1 && (
          <select
            className="h-10 rounded-lg border px-3 text-sm"
            value={shopId}
            onChange={(e) => setShopId(e.target.value)}
          >
            {shops.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        )}

        {shops.length === 0 && (
          <Card>
            <EmptyState
              icon={Store}
              title="Aucune boutique"
              description="Créez une boutique pour activer automatiquement son wallet vendeur."
              action={{ label: "Créer une boutique", onClick: () => (window.location.href = "/dashboard/shop") }}
            />
          </Card>
        )}

        {loading && !wallet && (
          <div className="grid gap-4 sm:grid-cols-3">
            {[0, 1, 2].map((item) => (
              <Card key={item}>
                <CardContent className="p-6 space-y-3">
                  <div className="h-4 w-24 rounded bg-muted animate-pulse" />
                  <div className="h-8 w-36 rounded bg-muted animate-pulse" />
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {wallet && (
          <div className="grid gap-4 sm:grid-cols-3">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm text-muted-foreground flex items-center gap-2">
                  <Banknote className="h-4 w-4" /> Disponible
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold text-emerald-600">
                  {formatCurrency(wallet.availableBalance, wallet.currency)}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm text-muted-foreground flex items-center gap-2">
                  <Lock className="h-4 w-4" /> Bloqué (escrow)
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold text-amber-600">
                  {formatCurrency(wallet.lockedBalance, wallet.currency)}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  En attente validation Michevox ou délai client
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm text-muted-foreground flex items-center gap-2">
                  <Clock className="h-4 w-4" /> Autres réserves
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">
                  {formatCurrency(wallet.pendingBalance, wallet.currency)}
                </p>
              </CardContent>
            </Card>
          </div>
        )}

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Demander un retrait</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2 items-end">
            <Input
              type="number"
              placeholder="Montant"
              value={withdrawAmount}
              onChange={(e) => setWithdrawAmount(e.target.value)}
              className="max-w-[200px]"
            />
            <Button onClick={() => void requestWithdraw()} disabled={loading}>
              Retirer
            </Button>
            {msg && <p className="text-sm w-full text-muted-foreground">{msg}</p>}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
