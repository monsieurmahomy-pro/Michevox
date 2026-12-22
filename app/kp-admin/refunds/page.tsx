"use client";

import { useEffect, useState } from "react";
import KpAdminLayout from "@/components/admin/KpAdminLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatCurrency } from "@/lib/utils";
import { RefreshCw } from "lucide-react";

type RefundRow = {
  id: string;
  reason: string;
  status: string;
  amount: number;
  currency: string;
  createdAt: string;
  adminNotes: string | null;
  shop: { name: string; slug: string };
  customer: { name: string; email: string };
  order: { id: string; escrowStatus: string };
};

export default function KpAdminRefundsPage() {
  const [rows, setRows] = useState<RefundRow[]>([]);
  const [status, setStatus] = useState("pending");
  const [error, setError] = useState("");
  const [acting, setActing] = useState<string | null>(null);

  async function load() {
    const params = new URLSearchParams();
    if (status) params.set("status", status);
    const res = await fetch(`/api/admin/refunds?${params}`, { credentials: "include" });
    const d = await res.json();
    if (!res.ok) setError(d.error ?? "Erreur");
    else {
      setError("");
      setRows(d.refunds ?? []);
    }
  }

  useEffect(() => {
    void load();
  }, [status]);

  async function patch(id: string, action: "approve" | "reject" | "complete") {
    setActing(id);
    const res = await fetch(`/api/admin/refunds/${id}`, {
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
            <RefreshCw className="h-7 w-7 text-primary" />
            Remboursements clients
          </h1>
          <p className="text-muted-foreground mt-1">
            Validez ou rejetez les demandes — les fonds escrow sont libérés selon la politique.
          </p>
        </div>

        <select
          className="h-10 rounded-lg border px-3 text-sm bg-background"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
        >
          <option value="pending">En attente</option>
          <option value="approved">Approuvés</option>
          <option value="completed">Terminés</option>
          <option value="rejected">Rejetés</option>
          <option value="">Tous</option>
        </select>

        {error && <p className="text-sm text-destructive">{error}</p>}

        <div className="space-y-3">
          {rows.map((r) => (
            <Card key={r.id}>
              <CardHeader className="py-3 px-4">
                <CardTitle className="text-base flex justify-between gap-2">
                  <span>
                    {r.customer.name} — {r.shop.name}
                  </span>
                  <Badge>{r.status}</Badge>
                </CardTitle>
                <p className="text-xs text-muted-foreground">
                  {formatCurrency(r.amount, r.currency)} — escrow commande : {r.order.escrowStatus}
                </p>
                <p className="text-sm mt-2">{r.reason}</p>
              </CardHeader>
              {r.status === "pending" && (
                <CardContent className="px-4 pb-4 flex gap-2">
                  <Button size="sm" loading={acting === r.id} onClick={() => void patch(r.id, "approve")}>
                    Approuver (débloquer escrow)
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={acting === r.id}
                    onClick={() => void patch(r.id, "reject")}
                  >
                    Rejeter
                  </Button>
                </CardContent>
              )}
              {r.status === "approved" && (
                <CardContent className="px-4 pb-4">
                  <Button size="sm" loading={acting === r.id} onClick={() => void patch(r.id, "complete")}>
                    Marquer remboursement effectué
                  </Button>
                </CardContent>
              )}
            </Card>
          ))}
        </div>
      </div>
    </KpAdminLayout>
  );
}
