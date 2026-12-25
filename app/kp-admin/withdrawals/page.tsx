"use client";

import { useEffect, useState } from "react";
import KpAdminLayout from "@/components/admin/KpAdminLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatCurrency } from "@/lib/utils";
import { Banknote, Loader2 } from "lucide-react";
import { shopHostLabel } from "@/lib/shop-url";

type WithdrawalRow = {
  id: string;
  amount: number;
  netAmount: number;
  currency: string;
  status: string;
  createdAt: string;
  rejectReason: string | null;
  shop: { name: string; slug: string } | null;
};

export default function KpAdminWithdrawalsPage() {
  const [rows, setRows] = useState<WithdrawalRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [acting, setActing] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    const res = await fetch("/api/admin/withdrawals", { credentials: "include" });
    const d = await res.json();
    if (!res.ok) {
      setError(d.error ?? "Accès refusé");
      setRows([]);
    } else {
      setError("");
      setRows(d.withdrawals ?? []);
    }
    setLoading(false);
  }

  useEffect(() => {
    void load();
  }, []);

  async function patch(id: string, action: "approve" | "reject" | "complete") {
    setActing(id);
    const res = await fetch(`/api/admin/withdrawals/${id}`, {
      method: "PATCH",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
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
            <Banknote className="h-7 w-7 text-primary" />
            Retraits vendeurs
          </h1>
          <p className="text-muted-foreground mt-1">
            Approuvez, rejetez ou marquez comme payées les demandes de retrait.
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
          <p className="text-muted-foreground text-sm">Aucune demande de retrait.</p>
        ) : (
          <div className="space-y-3">
            {rows.map((w) => (
              <Card key={w.id}>
                <CardHeader className="py-3 px-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <CardTitle className="text-base font-semibold">
                      {w.shop?.name ?? "Wallet"} — {formatCurrency(w.netAmount, w.currency)}
                    </CardTitle>
                    <Badge variant={w.status === "completed" ? "success" : "secondary"}>
                      {w.status}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {new Date(w.createdAt).toLocaleString("fr-FR")}
                    {w.shop ? ` · ${shopHostLabel(w.shop.slug)}` : ""}
                  </p>
                </CardHeader>
                {w.status === "pending" && (
                  <CardContent className="pt-0 px-4 pb-4 flex gap-2">
                    <Button size="sm" loading={acting === w.id} onClick={() => void patch(w.id, "approve")}>
                      Approuver
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={acting === w.id}
                      onClick={() => void patch(w.id, "reject")}
                    >
                      Rejeter
                    </Button>
                  </CardContent>
                )}
                {w.status === "approved" && (
                  <CardContent className="pt-0 px-4 pb-4">
                    <Button size="sm" loading={acting === w.id} onClick={() => void patch(w.id, "complete")}>
                      Marquer payé
                    </Button>
                  </CardContent>
                )}
                {w.rejectReason && (
                  <CardContent className="pt-0 px-4 pb-3 text-xs text-muted-foreground">
                    Motif : {w.rejectReason}
                  </CardContent>
                )}
              </Card>
            ))}
          </div>
        )}
      </div>
    </KpAdminLayout>
  );
}
