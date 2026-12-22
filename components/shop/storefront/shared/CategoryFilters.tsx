"use client";

import { cn } from "@/lib/utils";
import type { StorefrontCategory, StorefrontProduct } from "@/lib/storefront/types";

type Props = {
  categoryId: string | "all" | "featured";
  setCategoryId: (id: string | "all" | "featured") => void;
  rootCategories: StorefrontCategory[];
  featured: StorefrontProduct[];
  accent: string;
  className?: string;
  pillClass?: string;
  dark?: boolean;
};

export default function CategoryFilters({
  categoryId,
  setCategoryId,
  rootCategories,
  featured,
  accent,
  className,
  pillClass = "shrink-0 px-4 py-2 rounded-full text-sm font-medium border transition-colors",
  dark = false,
}: Props) {
  const inactive = dark
    ? "border-zinc-700 text-zinc-300 hover:border-zinc-500"
    : "border-transparent hover:border-muted-foreground/30";

  return (
    <div className={cn("flex gap-2 overflow-x-auto pb-2 scrollbar-hide", className)}>
      <button
        type="button"
        onClick={() => setCategoryId("all")}
        className={cn(pillClass, categoryId === "all" ? "text-white border-transparent" : inactive)}
        style={categoryId === "all" ? { backgroundColor: accent } : {}}
      >
        Tout
      </button>
      {featured.length > 0 && (
        <button
          type="button"
          onClick={() => setCategoryId("featured")}
          className={cn(pillClass, categoryId === "featured" ? "text-white border-transparent" : inactive)}
          style={categoryId === "featured" ? { backgroundColor: accent } : {}}
        >
          ⭐ Vedettes
        </button>
      )}
      {rootCategories.map((cat) => (
        <button
          key={cat.id}
          type="button"
          onClick={() => setCategoryId(cat.id)}
          className={cn(pillClass, categoryId === cat.id ? "text-white border-transparent" : inactive)}
          style={categoryId === cat.id ? { backgroundColor: accent } : {}}
        >
          {cat.name}
        </button>
      ))}
    </div>
  );
}
