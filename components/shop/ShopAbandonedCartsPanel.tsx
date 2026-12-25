"use client";

import { useEffect, useState } from "react";
import { MessageCircle, ShoppingBag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { formatCurrency } from "@/lib/utils";

type Cart = {
  id: string;
  customerName: string;
  customerPhone: string | null;
  subtotal: number;
  updatedAt: string;
  items: { title: string; quantity: number }[];
};

export default function ShopAbandonedCartsPanel({
  shopId,
  currency,
}: {
  shopId: string;
  currency: string;
}) {
  const [carts, setCarts] = useState<Cart[]>([]);

  useEffect(() => {
    void (async () => {
      const res = await fetch(`/api/shop/abandoned-carts?shopId=${encodeURIComponent(shopId)}`);
      const data = await res.json();
      setCarts(data.carts ?? []);
    })();
  }, [shopId]);

  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">
        Clients qui ont mis des articles au panier sans commander. Relancez-les en 1 clic sur WhatsApp —
        c&apos;est souvent 20 à 40 % de ventes récupérées.
      </p>
      {carts.length === 0 ? (
        <EmptyState
          icon={ShoppingBag}
          title="Aucun panier en attente"
          description="Dès qu'un client connecté remplit son panier, il apparaîtra ici."
        />
      ) : (
        carts.map((c) => {
          const phone = (c.customerPhone ?? "").replace(/[^\d]/g, "");
          const titles = c.items.map((i) => `${i.quantity}× ${i.title}`).join(", ");
          const wa = phone
            ? `https://wa.me/${phone}?text=${encodeURIComponent(
                `Bonjour ${c.customerName}, votre panier (${titles}) vous attend. On vous le réserve ?`
              )}`
            : null;
          return (
            <Card key={c.id}>
              <CardContent className="p-4 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-medium">{c.customerName}</p>
                  <p className="text-xs text-muted-foreground truncate">{titles}</p>
                  <p className="text-sm font-semibold mt-1">{formatCurrency(c.subtotal, currency)}</p>
                </div>
                {wa && (
                  <Button size="sm" asChild>
                    <a href={wa} target="_blank" rel="noopener noreferrer">
                      <MessageCircle className="h-4 w-4 mr-1" />
                      Relancer
                    </a>
                  </Button>
                )}
              </CardContent>
            </Card>
          );
        })
      )}
    </div>
  );
}
