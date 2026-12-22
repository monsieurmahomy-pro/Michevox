"use client";

import { cn } from "@/lib/utils";
import { Card } from "./card";
import type { LucideIcon } from "lucide-react";

interface StatCardProps {
  label: string;
  value: string | number;
  change?: string;
  changeType?: "positive" | "negative" | "neutral";
  icon: LucideIcon;
  iconColor?: string;
  className?: string;
}

export function StatCard({
  label,
  value,
  change,
  changeType = "positive",
  icon: Icon,
  iconColor = "text-primary",
  className,
}: StatCardProps) {
  return (
    <Card className={cn("p-6 group", className)}>
      <div className="flex items-start justify-between">
        <div className="space-y-2">
          <p className="text-sm font-medium text-muted-foreground">{label}</p>
          <p className="text-3xl font-bold tracking-tight">{value}</p>
          {change && (
            <p
              className={cn("text-xs font-medium", {
                "text-emerald-600 dark:text-emerald-400": changeType === "positive",
                "text-red-600 dark:text-red-400": changeType === "negative",
                "text-muted-foreground": changeType === "neutral",
              })}
            >
              {change}
            </p>
          )}
        </div>
        <div
          className={cn(
            "p-3 rounded-xl bg-primary/10 transition-colors group-hover:bg-primary/20",
            iconColor
          )}
        >
          <Icon className="h-6 w-6" />
        </div>
      </div>
    </Card>
  );
}
