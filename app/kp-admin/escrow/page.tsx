"use client";

import { useEffect, useState } from "react";
import KpAdminLayout from "@/components/admin/KpAdminLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatCurrency } from "@/lib/utils";
import { Lock, Loader2, CheckCircle } from "lucide-react";

type EscrowOrderRow = {
  id: string;
  customerName: string;
  customerPhone: string;
  totalAmount: number;
  sellerNetAmount: number;
  currency: string;
  status: string;
  escrowStatus: string;
  deliveryZoneLabel: string;
  confirmWindow: string;
  deliveryCity: string | null;
  deliveryConfirmedAt: string | null;
  deliveryConfirmedBy: string | null;
  escrowAutoReleaseAt: string | null;
  paidAt: string | null;
  shop: { name: string; slug: string };
};

export default function KpAdminEscrowPage() {
  const [rows, setRows] = useState<EscrowOrderRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [acting, setActing] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    const res = await fetch("/api/admin/escrow-orders?status=held", {
      credentials: "include",
    });
    const d = await res.json();
    if (!res.ok) {
      setError(d.error ?? "Accès refusé");
      setRows([]);
    } else {
      setError("");
      setRows(d.orders ?? []);
    }
    setLoading(false);
  }

  useEffect(() => {
    void load();
  }, []);

  async function release(orderId: string) {
    setActing(orderId);
    const res = await fetch(`/api/admin/escrow-orders/${orderId}/release`, {
      method: "POST",
      credentials: "include",
    });
    if (res.ok) await load();
    else {
      const d = await res.json();
      setError(d.error ?? "Erreur");
    }
    setActing(null);
  }

  return (
    <KpAdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Lock className="h-7 w-7 text-primary" />
            Escrow & confirmation des ventes
          </h1>
          <p className="text-muted-foreground mt-1">
            Validez la libération des fonds vers le wallet vendeur après livraison confirmée.
          </p>
        </div>

        {error && (
          <p className="text-sm text-destructive bg-destructive/10 p-3 rounded-lg">{error}</p>
        )}

        {loading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : rows.length === 0 ? (
          <p className="text-muted-foreground text-sm">Aucune vente en attente de déblocage.</p>
        ) : (
          <div className="space-y-3">
            {rows.map((o) => {
              const autoAt = o.escrowAutoReleaseAt ? new Date(o.escrowAutoReleaseAt) : null;
              const overdue = autoAt ? autoAt.getTime() <= Date.now() : false;
              return (
                <Card key={o.id}>
                  <CardHeader className="py-3 px-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <CardTitle className="text-base font-semibold">
                        {o.shop.name} — {formatCurrency(o.sellerNetAmount, o.currency)} net
                      </CardTitle>
                      <Badge variant={overdue ? "destructive" : "secondary"}>
                        {overdue ? "Délai expiré" : "En attente"}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">
                      Client : {o.customerName} ({o.customerPhone}) — {o.deliveryZoneLabel} (
                      {o.confirmWindow})
                    </p>
                    {o.deliveryConfirmedAt && (
                      <p className="text-xs text-emerald-600 mt-1 flex items-center gap-1">
                        <CheckCircle className="h-3 w-3" />
                        Réception confirmée le{" "}
                        {new Date(o.deliveryConfirmedAt).toLocaleString("fr-FR")}
                      </p>
                    )}
                    {autoAt && (
                      <p className="text-xs text-muted-foreground mt-1">
                        Auto-libération : {autoAt.toLocaleString("fr-FR")}
                      </p>
                    )}
                  </CardHeader>
                  <CardContent className="px-4 pb-4 flex flex-wrap gap-2">
                    <Button size="sm" loading={acting === o.id} onClick={() => void release(o.id)}>
                      Confirmer et débloquer le wallet
                    </Button>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </KpAdminLayout>
  );
}
