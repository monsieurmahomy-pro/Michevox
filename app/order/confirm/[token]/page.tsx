"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { CheckCircle, Loader2, Package } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { formatCurrency } from "@/lib/utils";

type OrderPreview = {
  customerName: string;
  totalAmount: number;
  currency: string;
  escrowStatus: string;
  deliveryZoneLabel: string;
  confirmWindow: string;
  escrowAutoReleaseAt: string | null;
  deliveryConfirmedAt: string | null;
  shop: { name: string; logoUrl: string | null };
};

export default function ConfirmDeliveryPage() {
  const params = useParams();
  const token = String(params.token ?? "");
  const [order, setOrder] = useState<OrderPreview | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    void fetch(`/api/public/orders/confirm-delivery?token=${encodeURIComponent(token)}`)
      .then((r) => r.json())
      .then((d: { order?: OrderPreview; error?: string }) => {
        if (d.order) {
          setOrder(d.order);
          if (d.order.deliveryConfirmedAt) setDone(true);
        } else setError(d.error ?? "Lien invalide");
      })
      .finally(() => setLoading(false));
  }, [token]);

  async function confirm() {
    setSubmitting(true);
    setError("");
    const res = await fetch("/api/public/orders/confirm-delivery", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
    });
    const d = await res.json();
    if (!res.ok) {
      setError(d.error ?? "Erreur");
      setSubmitting(false);
      return;
    }
    setDone(true);
    setSubmitting(false);
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const autoDate = order?.escrowAutoReleaseAt
    ? new Date(order.escrowAutoReleaseAt).toLocaleString("fr-FR")
    : null;

  return (
    <main className="min-h-screen bg-gradient-to-b from-muted/40 to-background flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardContent className="p-6 text-center space-y-4">
          {order?.shop.logoUrl && (
            <img
              src={order.shop.logoUrl}
              alt=""
              className="h-14 w-14 rounded-xl mx-auto object-cover"
            />
          )}
          <Package className="h-10 w-10 text-primary mx-auto" />
          <h1 className="text-xl font-bold">Confirmer la réception</h1>
          {order && (
            <p className="text-sm text-muted-foreground">
              Commande chez <strong>{order.shop.name}</strong>
              <br />
              {formatCurrency(order.totalAmount, order.currency)} — {order.customerName}
              <br />
              Zone : {order.deliveryZoneLabel} — délai : {order.confirmWindow}
            </p>
          )}

          {done ? (
            <div className="py-4 text-emerald-600 flex flex-col items-center gap-2">
              <CheckCircle className="h-12 w-12" />
              <p className="font-medium">Merci ! Livraison confirmée.</p>
              <p className="text-xs text-muted-foreground max-w-sm">
                Michevox validera le déblocage des fonds vers le vendeur. Sans confirmation de
                votre part avant la date limite, la livraison est considérée comme réussie et
                les fonds sont libérés automatiquement.
              </p>
            </div>
          ) : order?.escrowStatus === "held" ? (
            <>
              <p className="text-xs text-muted-foreground text-left">
                En confirmant, vous attestez avoir reçu votre colis. Les fonds restent protégés
                par Michevox jusqu&apos;à validation administrateur. Si vous ne confirmez pas
                avant le {autoDate ?? "délai indiqué"}, la réception sera présumée et le vendeur
                sera payé automatiquement.
              </p>
              <Button
                className="w-full"
                size="lg"
                loading={submitting}
                onClick={() => void confirm()}
              >
                J&apos;ai bien reçu ma commande
              </Button>
            </>
          ) : (
            <p className="text-sm text-muted-foreground">
              Cette commande ne nécessite plus de confirmation.
            </p>
          )}

          <Link
            href="/legal/marketplace"
            className="text-xs text-primary underline block"
            target="_blank"
          >
            Conditions de vente et livraison
          </Link>

          {error && (
            <p className="text-sm text-destructive bg-destructive/10 p-2 rounded-lg">{error}</p>
          )}
        </CardContent>
      </Card>
    </main>
  );
}
