"use client";

import { useEffect, useState } from "react";
import {
  Users,
  ShoppingBag,
  Send,
  DollarSign,
  Store,
  TrendingUp,
  AlertCircle,
} from "lucide-react";
import { StatCard } from "@/components/ui/stat-card";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency } from "@/lib/utils";

type StatsData = {
  contacts: number;
  scheduledMessages: number;
  sentMessages: number;
  failedMessages: number;
  shops: number;
  totalOrders: number;
  totalProducts: number;
  revenue: number;
  paidOrderCount: number;
  totalOrderAmount: number;
};

export default function StatsOverview() {
  const [data, setData] = useState<StatsData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/dashboard/stats")
      .then((r) => r.json())
      .then(setData)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <Card key={i} className="p-6">
            <div className="animate-pulse space-y-3">
              <div className="h-4 bg-muted rounded w-24" />
              <div className="h-8 bg-muted rounded w-16" />
            </div>
          </Card>
        ))}
      </div>
    );
  }

  if (!data) return null;

  const conversionRate =
    data.totalOrders > 0 && data.contacts > 0
      ? ((data.paidOrderCount / data.contacts) * 100).toFixed(1)
      : "0";

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      <StatCard
        label="Revenus"
        value={formatCurrency(data.revenue)}
        icon={DollarSign}
        change={`${data.paidOrderCount} paiement(s) reçu(s)`}
        changeType="positive"
        iconColor="text-emerald-600"
      />
      <StatCard
        label="Commandes"
        value={data.totalOrders.toLocaleString("fr-FR")}
        icon={ShoppingBag}
        change={`Montant total: ${formatCurrency(data.totalOrderAmount)}`}
        changeType="neutral"
        iconColor="text-blue-600"
      />
      <StatCard
        label="Contacts"
        value={data.contacts.toLocaleString("fr-FR")}
        icon={Users}
        change={`${data.shops} boutique(s)`}
        changeType="neutral"
        iconColor="text-purple-600"
      />
      <StatCard
        label="Taux de conversion"
        value={`${conversionRate}%`}
        icon={TrendingUp}
        change={`${data.sentMessages} messages envoyés`}
        changeType={Number(conversionRate) > 5 ? "positive" : "neutral"}
        iconColor="text-orange-600"
      />
      <StatCard
        label="Messages envoyés"
        value={data.sentMessages.toLocaleString("fr-FR")}
        icon={Send}
        change={`${data.scheduledMessages} planifiés`}
        changeType="neutral"
      />
      <StatCard
        label="Messages échoués"
        value={data.failedMessages.toLocaleString("fr-FR")}
        icon={AlertCircle}
        changeType="negative"
        iconColor="text-destructive"
      />
      <StatCard
        label="Produits"
        value={data.totalProducts.toLocaleString("fr-FR")}
        icon={Store}
        change={`${data.shops} boutique(s)`}
        changeType="neutral"
        iconColor="text-teal-600"
      />
      <StatCard
        label="Boutiques"
        value={data.shops.toLocaleString("fr-FR")}
        icon={Store}
        changeType="neutral"
        iconColor="text-indigo-600"
      />
    </div>
  );
}
