"use client";

import { useEffect, useState } from "react";
import KpAdminLayout from "@/components/admin/KpAdminLayout";
import { Card, CardContent } from "@/components/ui/card";
import { formatCurrency } from "@/lib/utils";
import { ArrowRightLeft } from "lucide-react";

type TxRow = {
  id: string;
  type: string;
  amount: number;
  currency: string;
  description: string | null;
  createdAt: string;
  orderId: string | null;
};

export default function KpAdminTransactionsPage() {
  const [rows, setRows] = useState<TxRow[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    void fetch("/api/admin/transactions", { credentials: "include" })
      .then((r) => r.json())
      .then((d: { transactions?: TxRow[]; error?: string }) => {
        if (d.transactions) setRows(d.transactions);
        else setError(d.error ?? "Erreur");
      });
  }, []);

  return (
    <KpAdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <ArrowRightLeft className="h-7 w-7 text-primary" />
            Transactions
          </h1>
          <p className="text-muted-foreground mt-1">
            Journal des mouvements financiers sur la plateforme Michevox.
          </p>
        </div>
        {error && <p className="text-sm text-destructive">{error}</p>}
        <div className="space-y-2">
          {rows.map((t) => (
            <Card key={t.id}>
              <CardContent className="p-4 flex flex-wrap justify-between gap-2">
                <div>
                  <p className="font-medium text-sm">{t.type}</p>
                  <p className="text-xs text-muted-foreground">{t.description}</p>
                  {t.orderId && (
                    <p className="text-[10px] text-muted-foreground">Commande {t.orderId}</p>
                  )}
                </div>
                <div className="text-right">
                  <p className="font-semibold">{formatCurrency(t.amount, t.currency)}</p>
                  <p className="text-[10px] text-muted-foreground">
                    {new Date(t.createdAt).toLocaleString("fr-FR")}
                  </p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </KpAdminLayout>
  );
}
