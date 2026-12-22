"use client";

import { useState } from "react";
import { BadgeCheck, Loader2, ShieldCheck } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import CertifiedBadge from "@/components/shop/CertifiedBadge";
import { formatCurrency, formatDate } from "@/lib/utils";
import {
  CERTIFICATION_PRICE_GNF,
  CERTIFIED_PRIVILEGES,
} from "@/lib/shop/certification-constants";

type ShopLite = {
  id: string;
  name: string;
  isCertified?: boolean;
  certifiedAt?: string | Date | null;
  certificationExpiresAt?: string | Date | null;
};

export default function ShopCertificationCard({
  shop,
  onPaid,
}: {
  shop: ShopLite;
  onPaid?: () => void;
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const expiresAt = shop.certificationExpiresAt
    ? new Date(shop.certificationExpiresAt)
    : null;
  const active = Boolean(shop.isCertified && (!expiresAt || expiresAt.getTime() > Date.now()));

  async function startPayment() {
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/shop/certification", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ shopId: shop.id }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Paiement impossible");
        return;
      }
      if (data.alreadyCertified) {
        onPaid?.();
        return;
      }
      if (data.checkoutUrl) {
        window.location.href = data.checkoutUrl as string;
        return;
      }
      setError("URL de paiement introuvable");
    } catch {
      setError("Erreur réseau");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card className="border-sky-200/70 dark:border-sky-900/50">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <ShieldCheck className="h-5 w-5 text-sky-600" />
          Certification boutique
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          {active ? (
            <>
              <CertifiedBadge />
              {expiresAt && (
                <Badge variant="secondary">Valide jusqu’au {formatDate(expiresAt)}</Badge>
              )}
            </>
          ) : (
            <Badge variant="outline">Non certifiée</Badge>
          )}
          <span className="text-sm font-semibold">
            {formatCurrency(CERTIFICATION_PRICE_GNF, "GNF")} / an
          </span>
        </div>
        <p className="text-sm text-muted-foreground">
          Certifiez <strong>{shop.name}</strong> pour mettre vos produits en avant sur le
          Marketplace et rassurer vos acheteurs.
        </p>
        <ul className="grid gap-2 text-sm">
          {CERTIFIED_PRIVILEGES.map((item) => (
            <li key={item} className="flex items-start gap-2">
              <BadgeCheck className="h-4 w-4 text-sky-600 mt-0.5 shrink-0" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
        {error && <p className="text-sm text-destructive">{error}</p>}
        {!active && (
          <Button onClick={() => void startPayment()} disabled={loading}>
            {loading ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <BadgeCheck className="h-4 w-4 mr-2" />}
            Certifier pour {formatCurrency(CERTIFICATION_PRICE_GNF, "GNF")}
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
