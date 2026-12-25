"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  LogOut,
  MessageSquare,
  Package,
  RefreshCw,
  Send,
  ShoppingBag,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { formatCurrency } from "@/lib/utils";
import { shopHref } from "@/lib/shop-url";

type Order = {
  id: string;
  totalAmount: number;
  currency: string;
  status: string;
  paymentStatus: string;
  escrowStatus: string;
  createdAt: string;
  items: { titleSnapshot: string; quantity: number }[];
  refundRequests: { id: string; status: string; reason: string }[];
};

type Message = {
  id: string;
  body: string;
  direction: string;
  createdAt: string;
};

export default function CustomerAccountPage({ slug }: { slug: string }) {
  const router = useRouter();
  const [orders, setOrders] = useState<Order[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [customer, setCustomer] = useState<{ name: string; email: string } | null>(null);
  const [tab, setTab] = useState<"orders" | "messages" | "refunds">("orders");
  const [messageBody, setMessageBody] = useState("");
  const [refundOrderId, setRefundOrderId] = useState("");
  const [refundReason, setRefundReason] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(true);
  const [loyalty, setLoyalty] = useState<{ points: number; currency: string } | null>(null);

  async function load() {
    setLoading(true);
    const [meRes, ordersRes, msgRes, loyRes] = await Promise.all([
      fetch(`/api/public/shop/${slug}/auth/me`, { credentials: "include" }),
      fetch(`/api/customer/shop/${slug}/orders`, { credentials: "include" }),
      fetch(`/api/customer/shop/${slug}/messages`, { credentials: "include" }),
      fetch(`/api/customer/shop/${slug}/loyalty`, { credentials: "include" }),
    ]);
    if (meRes.ok) {
      const me = await meRes.json();
      setCustomer(me.customer);
    }
    if (ordersRes.ok) {
      const d = await ordersRes.json();
      setOrders(d.orders ?? []);
    }
    if (msgRes.ok) {
      const d = await msgRes.json();
      setMessages(d.messages ?? []);
    }
    if (loyRes.ok) {
      const d = await loyRes.json();
      setLoyalty({ points: d.points ?? 0, currency: d.currency ?? "XOF" });
    }
    setLoading(false);
  }

  useEffect(() => {
    void load();
  }, [slug]);

  async function sendMessage() {
    if (!messageBody.trim()) return;
    const res = await fetch(`/api/customer/shop/${slug}/messages`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ body: messageBody }),
    });
    if (res.ok) {
      setMessageBody("");
      setSuccess("Message envoyé à la boutique.");
      void load();
    } else {
      const d = await res.json();
      setError(d.error ?? "Erreur");
    }
  }

  async function requestRefund() {
    if (!refundOrderId || refundReason.length < 10) {
      setError("Sélectionnez une commande et décrivez votre demande (10 car. min).");
      return;
    }
    const res = await fetch(`/api/customer/shop/${slug}/refunds`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId: refundOrderId, reason: refundReason }),
    });
    const d = await res.json();
    if (res.ok) {
      setSuccess("Demande de remboursement envoyée.");
      setRefundReason("");
      void load();
    } else {
      setError(d.error ?? "Erreur");
    }
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST", credentials: "include" });
    router.push(shopHref(slug, "/", "?auth=login"));
    router.refresh();
  }

  return (
    <div className="min-h-screen bg-muted/20">
      <header className="border-b bg-background">
        <div className="max-w-3xl mx-auto px-4 py-4 flex items-center justify-between">
          <Link
            href={shopHref(slug)}
            className="text-sm text-muted-foreground hover:text-foreground inline-flex items-center gap-1"
          >
            <ArrowLeft className="h-4 w-4" />
            Retour à la boutique
          </Link>
          {customer && (
            <div className="flex items-center gap-3">
              <p className="text-sm font-medium hidden sm:block">{customer.name}</p>
              <Button type="button" size="sm" variant="outline" onClick={() => void logout()}>
                <LogOut className="h-4 w-4 mr-1.5" />
                Déconnexion
              </Button>
            </div>
          )}
        </div>
      </header>

      <main className="max-w-3xl mx-auto p-4 space-y-6">
        <div>
          <h1 className="text-2xl font-bold">Mon espace client</h1>
          <p className="text-muted-foreground text-sm mt-1">
            Commandes, remboursements et échanges avec la boutique
          </p>
          {loyalty && (
            <p className="text-sm mt-2 font-medium text-primary">
              Fidélité : {loyalty.points} point(s) — 100 points = {formatCurrency(1000, loyalty.currency)} de réduction
            </p>
          )}
        </div>

        <div className="flex gap-2 flex-wrap">
          {[
            { id: "orders" as const, label: "Mes commandes", icon: ShoppingBag },
            { id: "messages" as const, label: "Messages", icon: MessageSquare },
            { id: "refunds" as const, label: "Remboursements", icon: RefreshCw },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <Button
                key={t.id}
                variant={tab === t.id ? "default" : "outline"}
                size="sm"
                onClick={() => setTab(t.id)}
              >
                <Icon className="h-4 w-4 mr-1" />
                {t.label}
              </Button>
            );
          })}
        </div>

        {error && <p className="text-sm text-destructive bg-destructive/10 p-3 rounded-lg">{error}</p>}
        {success && <p className="text-sm text-emerald-700 bg-emerald-50 p-3 rounded-lg">{success}</p>}

        {loading ? (
          <p className="text-muted-foreground text-sm">Chargement…</p>
        ) : tab === "orders" ? (
          <div className="space-y-3">
            {orders.length === 0 ? (
              <p className="text-muted-foreground text-sm">Aucune commande pour le moment.</p>
            ) : (
              orders.map((o) => (
                <Card key={o.id}>
                  <CardHeader className="py-3 px-4">
                    <CardTitle className="text-base flex justify-between gap-2">
                      <span>{formatCurrency(o.totalAmount, o.currency)}</span>
                      <Badge variant="secondary">{o.paymentStatus}</Badge>
                    </CardTitle>
                    <p className="text-xs text-muted-foreground">
                      {new Date(o.createdAt).toLocaleString("fr-FR")} — escrow : {o.escrowStatus}
                    </p>
                  </CardHeader>
                  <CardContent className="px-4 pb-4 text-sm">
                    <ul className="text-muted-foreground space-y-1">
                      {o.items.map((it, i) => (
                        <li key={i}>
                          {it.quantity}× {it.titleSnapshot}
                        </li>
                      ))}
                    </ul>
                    {o.refundRequests[0] && (
                      <p className="text-xs mt-2 text-amber-600">
                        Remboursement : {o.refundRequests[0].status}
                      </p>
                    )}
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        ) : tab === "messages" ? (
          <Card>
            <CardContent className="p-4 space-y-4">
              <div className="max-h-80 overflow-y-auto space-y-2">
                {messages.length === 0 ? (
                  <p className="text-sm text-muted-foreground">Aucun message. Écrivez à la boutique.</p>
                ) : (
                  messages.map((m) => (
                    <div
                      key={m.id}
                      className={`rounded-xl px-3 py-2 text-sm max-w-[85%] ${
                        m.direction === "inbound"
                          ? "bg-primary/10 ml-0 mr-auto"
                          : "bg-muted ml-auto mr-0"
                      }`}
                    >
                      {m.body}
                      <p className="text-[10px] text-muted-foreground mt-1">
                        {new Date(m.createdAt).toLocaleString("fr-FR")}
                      </p>
                    </div>
                  ))
                )}
              </div>
              <div className="flex gap-2">
                <Textarea
                  value={messageBody}
                  onChange={(e) => setMessageBody(e.target.value)}
                  placeholder="Votre message à la boutique…"
                  rows={2}
                  className="flex-1"
                />
                <Button onClick={() => void sendMessage()} size="icon" className="shrink-0 self-end">
                  <Send className="h-4 w-4" />
                </Button>
              </div>
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardContent className="p-4 space-y-4">
              <p className="text-sm text-muted-foreground">
                Demandez un remboursement pour une commande payée. L&apos;équipe Michevox validera selon
                la politique de vente.
              </p>
              <select
                className="w-full h-10 rounded-lg border px-3 text-sm bg-background"
                value={refundOrderId}
                onChange={(e) => setRefundOrderId(e.target.value)}
              >
                <option value="">Choisir une commande</option>
                {orders
                  .filter((o) => o.paymentStatus === "paid" && o.escrowStatus !== "refunded")
                  .map((o) => (
                    <option key={o.id} value={o.id}>
                      {formatCurrency(o.totalAmount, o.currency)} —{" "}
                      {new Date(o.createdAt).toLocaleDateString("fr-FR")}
                    </option>
                  ))}
              </select>
              <Textarea
                value={refundReason}
                onChange={(e) => setRefundReason(e.target.value)}
                placeholder="Motif de votre demande…"
                rows={4}
              />
              <Button onClick={() => void requestRefund()}>
                <Package className="h-4 w-4 mr-2" />
                Envoyer la demande
              </Button>
            </CardContent>
          </Card>
        )}
      </main>
    </div>
  );
}
