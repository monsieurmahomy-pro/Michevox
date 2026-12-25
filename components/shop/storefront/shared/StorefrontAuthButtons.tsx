"use client";

import Link from "next/link";
import { LogIn, LogOut, User, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { StorefrontState } from "@/components/shop/storefront/useStorefront";
import { shopHref } from "@/lib/shop-url";

type Props = {
  sf: StorefrontState;
  accent: string;
  variant?: "light" | "dark" | "gold";
  className?: string;
};

export default function StorefrontAuthButtons({
  sf,
  accent,
  variant = "light",
  className,
}: Props) {
  if (sf.authLoading) {
    return (
      <div className={cn("h-9 w-24 rounded-lg bg-muted/50 animate-pulse", className)} />
    );
  }

  if (sf.customer) {
    return (
      <div className={cn("flex items-center gap-1 shrink-0", className)}>
        <Link
          href={shopHref(sf.shopSlug, "/compte")}
          className={cn(
            "inline-flex items-center gap-2 text-sm font-medium rounded-lg px-3 py-2 transition-colors",
            variant === "dark"
              ? "text-zinc-200 hover:bg-zinc-800"
              : variant === "gold"
                ? "text-amber-900 hover:bg-amber-100/80"
                : "text-foreground hover:bg-muted"
          )}
        >
          <User className="h-4 w-4" style={{ color: accent }} />
          <span className="max-w-[100px] truncate hidden sm:inline">{sf.customer.name}</span>
          <span className="sm:hidden">Compte</span>
        </Link>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          className={cn(
            "px-2",
            variant === "dark" && "text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800",
            variant === "gold" && "text-amber-800 hover:bg-amber-100/80"
          )}
          title="Se déconnecter"
          onClick={() => void sf.logout()}
        >
          <LogOut className="h-4 w-4" />
          <span className="sr-only">Se déconnecter</span>
        </Button>
      </div>
    );
  }

  const outlineClass =
    variant === "dark"
      ? "border-zinc-600 text-zinc-200 hover:bg-zinc-800"
      : variant === "gold"
        ? "border-amber-300 text-amber-900 hover:bg-amber-50"
        : "";

  return (
    <div className={cn("flex items-center gap-2 shrink-0", className)}>
      <Button
        type="button"
        size="sm"
        variant="outline"
        className={outlineClass}
        onClick={() => sf.openAuth("login")}
      >
        <LogIn className="h-4 w-4 mr-1.5" />
        Se connecter
      </Button>
      <Button
        type="button"
        size="sm"
        style={{ backgroundColor: accent }}
        className={variant === "dark" ? "text-zinc-950" : "text-white"}
        onClick={() => sf.openAuth("register")}
      >
        <UserPlus className="h-4 w-4 mr-1.5" />
        S&apos;inscrire
      </Button>
    </div>
  );
}
