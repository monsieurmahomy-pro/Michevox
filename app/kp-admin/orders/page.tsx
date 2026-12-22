"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import KpAdminLayout from "@/components/admin/KpAdminLayout";
import { KP_ADMIN_BASE } from "@/components/admin/admin-nav";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatCurrency } from "@/lib/utils";
import { ShoppingBag } from "lucide-react";

type OrderRow = {
  id: string;
  customerName: string;
  totalAmount: number;
  currency: string;
  status: string;
  escrowStatus: string;
  deliveryZoneLabel: string;
  deliveryConfirmedAt: string | null;
  deliveryConfirmedBy: string | null;
  escrowAutoReleaseAt: string | null;
  shop: { name: string; isSuspended: boolean };
};

export default function KpAdminOrdersPage() {
  const [rows, setRows] = useState<OrderRow[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    void fetch("/api/admin/orders", { credentials: "include" })
      .then((r) => r.json())
      .then((d: { orders?: OrderRow[]; error?: string }) => {
        if (d.orders) setRows(d.orders);
        else setError(d.error ?? "Erreur");
      });
  }, []);

  return (
    <KpAdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <ShoppingBag className="h-7 w-7 text-primary" />
            Commandes payées
          </h1>
          <p className="text-muted-foreground mt-1">
            Surveillance des livraisons et confirmations clients sur toutes les boutiques.
          </p>
        </div>
        {error && <p className="text-sm text-destructive">{error}</p>}
        <div className="space-y-3">
          {rows.map((o) => (
            <Card key={o.id}>
              <CardHeader className="py-3 px-4">
                <CardTitle className="text-base flex flex-wrap justify-between gap-2">
                  <span>
                    {o.shop.name}
                    {o.shop.isSuspended && (
                      <Badge variant="destructive" className="ml-2">
                        Suspendue
                      </Badge>
                    )}{" "}
                    — {o.customerName}
                  </span>
                  <span>{formatCurrency(o.totalAmount, o.currency)}</span>
                </CardTitle>
                <p className="text-xs text-muted-foreground">
                  {o.deliveryZoneLabel} — escrow : {o.escrowStatus} — statut : {o.status}
                </p>
              </CardHeader>
              <CardContent className="px-4 pb-4 flex flex-wrap gap-2 items-center">
                {o.deliveryConfirmedAt ? (
                  <Badge variant="success">
                    Confirmé {o.deliveryConfirmedBy} —{" "}
                    {new Date(o.deliveryConfirmedAt).toLocaleDateString("fr-FR")}
                  </Badge>
                ) : (
                  <Badge variant="secondary">En attente confirmation client</Badge>
                )}
                {o.escrowAutoReleaseAt && (
                  <span className="text-xs text-muted-foreground">
                    Auto : {new Date(o.escrowAutoReleaseAt).toLocaleString("fr-FR")}
                  </span>
                )}
                {o.escrowStatus === "held" && (
                  <Link
                    href={`${KP_ADMIN_BASE}/escrow`}
                    className="text-xs text-primary underline ml-auto"
                  >
                    Confirmer dans Escrow →
                  </Link>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </KpAdminLayout>
  );
}
