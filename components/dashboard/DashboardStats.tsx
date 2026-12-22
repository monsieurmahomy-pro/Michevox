"use client";

import { useEffect, useState } from "react";
import {
  Users,
  ShoppingBag,
  Send,
  DollarSign,
  Store,
  Package,
  TrendingUp,
  CalendarClock,
  ArrowUpRight,
  ArrowDownRight,
} from "lucide-react";
import { StatCard } from "@/components/ui/stat-card";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/avatar";
import { cn, formatCurrency, formatDate } from "@/lib/utils";

type DashboardData = {
  contacts: number;
  scheduledMessages: number;
  sentMessages: number;
  failedMessages: number;
  shops: number;
  totalOrders: number;
  totalProducts: number;
  revenue: number;
  paidOrderCount: number;
  pipeline: Record<string, number>;
  recentContacts: Array<{
    id: string;
    name: string;
    phone: string;
    stage: string;
    createdAt: string;
  }>;
  recentOrders: Array<{
    totalAmount: number;
    createdAt: string;
    paymentStatus: string;
  }>;
  shopList: Array<{
    id: string;
    name: string;
    slug: string;
    isPublished: boolean;
    _count: { products: number; orders: number };
  }>;
};

const stageLabels: Record<string, string> = {
  new: "Nouveau",
  contacted: "Contacté",
  qualified: "Qualifié",
  proposal: "Proposition",
  won: "Gagné",
  lost: "Perdu",
};

const stageColors: Record<string, string> = {
  new: "bg-blue-500",
  contacted: "bg-amber-500",
  qualified: "bg-purple-500",
  proposal: "bg-indigo-500",
  won: "bg-emerald-500",
  lost: "bg-red-500",
};

export default function DashboardStats() {
  const [data, setData] = useState<DashboardData | null>(null);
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
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Card key={i} className="p-6">
              <div className="animate-pulse space-y-3">
                <div className="h-4 bg-muted rounded w-24" />
                <div className="h-8 bg-muted rounded w-16" />
              </div>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  if (!data) return null;

  const pipelineStages = ["new", "contacted", "qualified", "proposal", "won", "lost"];
  const pipelineTotal = Object.values(data.pipeline).reduce((a, b) => a + b, 0) || 1;

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          label="Contacts"
          value={data.contacts.toLocaleString("fr-FR")}
          icon={Users}
          change={`${data.pipeline.new ?? 0} nouveaux`}
          changeType="positive"
        />
        <StatCard
          label="Revenus"
          value={formatCurrency(data.revenue)}
          icon={DollarSign}
          change={`${data.paidOrderCount} paiement(s)`}
          changeType="positive"
          iconColor="text-emerald-600"
        />
        <StatCard
          label="Commandes"
          value={data.totalOrders.toLocaleString("fr-FR")}
          icon={ShoppingBag}
          change={`${data.totalProducts} produits`}
          changeType="neutral"
          iconColor="text-blue-600"
        />
        <StatCard
          label="Messages envoyés"
          value={data.sentMessages.toLocaleString("fr-FR")}
          icon={Send}
          change={`${data.scheduledMessages} planifiés`}
          changeType="neutral"
          iconColor="text-purple-600"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Pipeline CRM */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-primary" />
              Pipeline commercial
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex rounded-full overflow-hidden h-3 bg-muted mb-4">
              {pipelineStages.map((stage) => {
                const count = data.pipeline[stage] ?? 0;
                const pct = (count / pipelineTotal) * 100;
                if (pct === 0) return null;
                return (
                  <div
                    key={stage}
                    className={cn("h-full transition-all", stageColors[stage])}
                    style={{ width: `${pct}%` }}
                    title={`${stageLabels[stage]}: ${count}`}
                  />
                );
              })}
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-3">
              {pipelineStages.map((stage) => (
                <div key={stage} className="text-center">
                  <div className="text-2xl font-bold">{data.pipeline[stage] ?? 0}</div>
                  <div className="text-xs text-muted-foreground">{stageLabels[stage]}</div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Boutiques */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Store className="h-5 w-5 text-primary" />
              Boutiques
            </CardTitle>
          </CardHeader>
          <CardContent>
            {data.shopList.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-4">
                Aucune boutique créée
              </p>
            ) : (
              <div className="space-y-3">
                {data.shopList.map((shop) => (
                  <div key={shop.id} className="flex items-center justify-between p-3 rounded-xl bg-muted/50">
                    <div>
                      <p className="font-medium text-sm">{shop.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {shop._count.products} produits · {shop._count.orders} commandes
                      </p>
                    </div>
                    <Badge variant={shop.isPublished ? "success" : "secondary"}>
                      {shop.isPublished ? "En ligne" : "Brouillon"}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recent contacts */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5 text-primary" />
            Contacts récents
          </CardTitle>
        </CardHeader>
        <CardContent>
          {data.recentContacts.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-4">Aucun contact</p>
          ) : (
            <div className="space-y-2">
              {data.recentContacts.map((contact) => (
                <div key={contact.id} className="flex items-center gap-3 p-3 rounded-xl hover:bg-muted/50 transition-colors">
                  <Avatar name={contact.name} size="sm" />
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm truncate">{contact.name}</p>
                    <p className="text-xs text-muted-foreground">{contact.phone}</p>
                  </div>
                  <Badge variant="outline" className="text-xs">
                    {stageLabels[contact.stage] ?? contact.stage}
                  </Badge>
                  <span className="text-xs text-muted-foreground hidden sm:block">
                    {formatDate(contact.createdAt)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
