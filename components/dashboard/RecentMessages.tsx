"use client";

import { CalendarClock, MessageSquare, CheckCircle2, AlertCircle } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";

type ScheduleItem = {
  id: string;
  title: string;
  status: string;
  scheduledAt: string;
  contact?: { name: string } | null;
};

export default function RecentMessages({ items = [] }: { items?: ScheduleItem[] }) {
  const statusBadge = (status: string) => {
    switch (status) {
      case "sent":
        return <Badge variant="success">Envoyé</Badge>;
      case "failed":
        return <Badge variant="destructive">Échec</Badge>;
      case "scheduled":
        return <Badge variant="info">Planifié</Badge>;
      case "paused":
        return <Badge variant="warning">En pause</Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <CalendarClock className="h-5 w-5 text-primary" />
          Messages planifiés
        </CardTitle>
      </CardHeader>
      <CardContent>
        {items.length === 0 ? (
          <EmptyState
            icon={MessageSquare}
            title="Aucun message planifié"
            description="Programmez des envois automatiques pour gagner du temps."
          />
        ) : (
          <div className="space-y-2">
            {items.map((item) => (
              <div
                key={item.id}
                className="flex items-center gap-3 p-3 rounded-xl hover:bg-muted/50 transition-colors"
              >
                <div className="p-2 rounded-lg bg-primary/10">
                  {item.status === "sent" ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  ) : item.status === "failed" ? (
                    <AlertCircle className="h-4 w-4 text-destructive" />
                  ) : (
                    <CalendarClock className="h-4 w-4 text-primary" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm truncate">{item.title}</p>
                  <p className="text-xs text-muted-foreground">
                    {item.contact?.name ?? "Tous"} ·{" "}
                    {new Date(item.scheduledAt).toLocaleString("fr-FR")}
                  </p>
                </div>
                {statusBadge(item.status)}
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
