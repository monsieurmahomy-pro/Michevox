"use client";

import Link from "next/link";
import {
  MessageSquare,
  CalendarClock,
  Users,
  Store,
  BarChart3,
  Plus,
} from "lucide-react";
import { cn } from "@/lib/utils";

const actions = [
  {
    icon: MessageSquare,
    label: "Messages",
    description: "Envoyer un message",
    href: "/dashboard/messages",
    gradient: "from-emerald-500 to-teal-600",
  },
  {
    icon: CalendarClock,
    label: "Planifier",
    description: "Programmer un envoi",
    href: "/dashboard/schedule",
    gradient: "from-blue-500 to-indigo-600",
  },
  {
    icon: Users,
    label: "Contacts",
    description: "Gérer les prospects",
    href: "/dashboard/contacts",
    gradient: "from-purple-500 to-violet-600",
  },
  {
    icon: Store,
    label: "Boutique",
    description: "Gérer les produits",
    href: "/dashboard/shop",
    gradient: "from-orange-500 to-red-600",
  },
  {
    icon: BarChart3,
    label: "Analytics",
    description: "Voir les stats",
    href: "/dashboard/stats",
    gradient: "from-pink-500 to-rose-600",
  },
];

export default function QuickActions() {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
      {actions.map((action) => {
        const Icon = action.icon;
        return (
          <Link
            key={action.href}
            href={action.href}
            className="group relative overflow-hidden rounded-xl border bg-card p-4 transition-all hover:shadow-lg hover:-translate-y-0.5"
          >
            <div
              className={cn(
                "inline-flex p-2.5 rounded-xl bg-gradient-to-br mb-3 text-white transition-transform group-hover:scale-110",
                action.gradient
              )}
            >
              <Icon className="h-5 w-5" />
            </div>
            <h3 className="font-semibold text-sm">{action.label}</h3>
            <p className="text-xs text-muted-foreground mt-0.5">{action.description}</p>
          </Link>
        );
      })}
    </div>
  );
}
