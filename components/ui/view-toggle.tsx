"use client";

import { LayoutGrid, List } from "lucide-react";
import { cn } from "@/lib/utils";

export type CatalogView = "grid" | "list";

export default function ViewToggle({
  value,
  onChange,
  className,
  variant = "default",
}: {
  value: CatalogView;
  onChange: (view: CatalogView) => void;
  className?: string;
  variant?: "default" | "dark" | "gold";
}) {
  const wrap = {
    default: "border bg-muted/50",
    dark: "border border-zinc-700 bg-zinc-900/80",
    gold: "border border-amber-200/70 bg-white/70",
  }[variant];
  const active = {
    default: "bg-background shadow-sm text-foreground",
    dark: "bg-zinc-800 text-zinc-50 shadow-sm",
    gold: "bg-white shadow-sm text-amber-900",
  }[variant];
  const idle = {
    default: "text-muted-foreground hover:text-foreground",
    dark: "text-zinc-500 hover:text-zinc-200",
    gold: "text-amber-800/50 hover:text-amber-900",
  }[variant];

  return (
    <div className={cn("inline-flex items-center rounded-xl p-1", wrap, className)}>
      <button
        type="button"
        aria-label="Affichage grille"
        aria-pressed={value === "grid"}
        onClick={() => onChange("grid")}
        className={cn("p-2 rounded-lg transition-colors", value === "grid" ? active : idle)}
      >
        <LayoutGrid className="h-4 w-4" />
      </button>
      <button
        type="button"
        aria-label="Affichage liste"
        aria-pressed={value === "list"}
        onClick={() => onChange("list")}
        className={cn("p-2 rounded-lg transition-colors", value === "list" ? active : idle)}
      >
        <List className="h-4 w-4" />
      </button>
    </div>
  );
}
